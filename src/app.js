{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const CL={brilliant:['Brillant','!!','#12b3b8'],great:['Très bon coup','!','#3f7fe0'],tricky:['Piégeux','!?','#7d5fe0'],best:['Meilleur coup','★','#2fa84f'],excellent:['Excellent','','#4fae63'],good:['Bon','','#7fa886'],book:['Théorie','','#a27d56'],forced:['Forcé','','#8e8e98'],inaccuracy:['Imprécision','?!','#eeb01c'],miss:['Occasion manquée','','#f0647a'],mistake:['Erreur','?','#f28a2e'],blunder:['Gaffe','??','#e23b36']};
const BAD=['inaccuracy','miss','mistake','blunder'],VAL={p:1,n:3,b:3,r:5,q:9,k:99};
const NOM={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
/* Icônes dessinées, 24 x 24, en blanc sur la couleur de la note */
const bang=x=>`<path d="M${x-1.9} 6.900a1.900 1.900 0 0 1 3.800 0l-.75 6.500a1.150 1.150 0 0 1-2.300 0z"/><circle cx="${x}" cy="17.300" r="1.700"/>`;
const ask=x=>`<path class="s" stroke-width="2.300" d="M${x-2.500} 8.500a2.600 2.600 0 1 1 4 2.200c-1 .7-1.500 1.200-1.500 2.500"/><circle cx="${x}" cy="17.300" r="1.600"/>`;
const GLYPH={brilliant:bang(9)+bang(15),great:bang(12),tricky:bang(7.600)+ask(15.600),best:'<path stroke="#fff" stroke-width="1.200" stroke-linejoin="round" d="M12 5.300l2.050 4.250 4.650.62-3.400 3.250.85 4.630L12 15.800l-4.150 2.250.85-4.630-3.400-3.250 4.650-.62z"/>',
excellent:'<rect x="5.600" y="10.800" width="2.900" height="7.200" rx="1"/><path d="M9.700 11.300l2.500-5.200c.4-.9 2.300-.6 2.300 1.100v2.700h2.700c1.100 0 1.900 1 1.700 2.100l-.9 4.500c-.2.900-.9 1.500-1.800 1.500H9.700z"/>',
good:'<path class="s" stroke-width="2.700" d="M7.300 12.500l3.300 3.300 6.300-7.200"/>',
book:'<path d="M11.400 8.300C9.900 7.200 7.900 6.900 6 7a.8.8 0 0 0-.8.8v7.600c0 .5.4.8.8.8 1.900-.1 3.900.2 5.400 1.300zM12.600 8.300C14.100 7.200 16.100 6.900 18 7a.8.8 0 0 1 .8.8v7.600c0 .5-.4.8-.8.8-1.900-.1-3.900.2-5.400 1.300z"/>',
forced:'<path class="s" stroke-width="2.500" d="M6.800 12h9.800M12.800 7.800L17 12l-4.200 4.200"/>',inaccuracy:ask(8.700)+bang(15.600),miss:'<path class="s" stroke-width="2.700" d="M8.300 8.300l7.400 7.400M15.700 8.300l-7.400 7.400"/>',mistake:ask(12),blunder:ask(7.600)+ask(16.200)};
/* Même famille de pastilles pour tout le reste : résultat, cadence, menu, actions, thèmes d'entraînement */
const DISC={
win:['#2fa84f','<path d="M5.300 8.300c0-.7.800-1 1.300-.6l2.700 2.200 1.950-3.500c.33-.6 1.170-.6 1.500 0l1.950 3.500 2.700-2.200c.5-.4 1.300-.1 1.300.6l-1 6.200H6.300z"/><rect x="6.300" y="15.700" width="11.400" height="2.100" rx="1"/>'],
los:['#e5484d','<rect x="6.700" y="5.300" width="2.100" height="13.600" rx="1.050"/><path d="M9.800 6.400c2.600-1.300 4.400 1.200 7.500.2.500-.2 1 .2 1 .7v5.300c0 .4-.2.7-.6.8-3.200 1-5-1.300-7.900-.2z"/>'],
nul:['#8b8f98','<rect x="6.700" y="8.100" width="10.600" height="2.700" rx="1.350"/><rect x="6.700" y="13.200" width="10.600" height="2.700" rx="1.350"/>'],
bullet:['#f08c2e','<path d="M17.900 6.100c-3.500-.4-6.200.7-8.300 2.800l-2.500 2.500 5.500 5.500 2.500-2.500c2.100-2.100 3.200-4.800 2.800-8.300z"/><path class="s" stroke-width="1.9" d="M8.900 16.700l-2.300 2.300M6.600 14.400l-1.300 1.300"/>'],
blitz:['#eab308','<path stroke="#fff" stroke-width="1" stroke-linejoin="round" d="M13.300 5 7 13.100h4.300L10.300 19l6.700-8.400h-4.400z"/>'],
rapid:['#2fa84f','<rect x="10.300" y="4.200" width="3.400" height="2.200" rx="1"/><path class="s" stroke-width="2.2" d="M12 7.900a5.400 5.400 0 1 0 0 10.800 5.400 5.400 0 0 0 0-10.800z"/><path class="s" stroke-width="2" d="M12 10.900v2.500l1.500 1"/>'],
daily:['#3b82e0','<circle cx="12" cy="12" r="3.500"/><path class="s" stroke-width="2" d="M12 5.300v.9M12 17.800v.9M5.300 12h.9M17.800 12h.9M7.300 7.300l.6.6M16.100 16.100l.6.6M16.700 7.300l-.6.6M7.900 16.100l-.6.6"/>'],
games:['#7d5fe0','<circle cx="12" cy="7.900" r="2.700"/><path d="M9.300 11h5.400c.6 0 .8.900.2 1.200-.6.300-.9.500-.9.900 0 1.300.8 2.200 2 3H8c1.200-.8 2-1.700 2-3 0-.4-.3-.6-.9-.9-.6-.3-.4-1.200.2-1.200z"/><rect x="7.100" y="16.700" width="9.800" height="2.200" rx="1.100"/>'],
train:['#f0702e','<circle cx="12" cy="12" r="2"/><path class="s" stroke-width="2" d="M12 5.700a6.300 6.300 0 1 0 0 12.600 6.300 6.300 0 0 0 0-12.600z"/>'],
set:['#6b7280',[7.700,12,16.300].map((y,i)=>`<rect x="6" y="${y-1}" width="12" height="2" rx="1"/><circle cx="${[14.500,9,15][i]}" cy="${y}" r="2.300"/>`).join('')],
show:['#e5484d','<path stroke="#fff" stroke-width="1.600" stroke-linejoin="round" d="M9.700 7.600v8.800l7-4.400z"/>'],
retry:['#f08c2e','<path class="s" stroke-width="2.3" d="M7.600 9.300a5.300 5.300 0 1 1-.7 3.900M7.200 6.300v3.200h3.200"/>'],
hint:['#eab308','<path d="M12 5a5 5 0 0 0-3 9c.5.4.8.8.800 1.400h4.400c0-.6.3-1 .8-1.400a5 5 0 0 0-3-9z"/><rect x="9.800" y="16.300" width="4.400" height="2.500" rx="1.100"/>'],
sol:['#3b82e0','<path fill-rule="evenodd" d="M12 7.300c-3.700 0-6.200 2.600-7.100 4.200a1 1 0 0 0 0 1c.9 1.600 3.400 4.200 7.100 4.200s6.200-2.600 7.100-4.200a1 1 0 0 0 0-1c-.9-1.600-3.400-4.200-7.100-4.200zm0 1.900a2.800 2.800 0 1 1 0 5.600 2.800 2.800 0 0 1 0-5.600z"/><circle cx="12" cy="12" r="1.300"/>'],
test:['#7d5fe0','<path d="M9.200 6.300c0-.9 1.200-1.300 1.700-.5l7 6.300c.7.600.3 1.700-.6 1.700h-3.200l1.500 3.200c.2.500 0 1-.5 1.200l-.9.4c-.5.200-1 0-1.200-.5l-1.500-3.200-1.500 1.300c-.3.300-.8.100-.8-.4z"/>'],
undo:['#6b7280','<path class="s" stroke-width="2.3" d="M9.300 6.700 6.200 9.800l3.100 3.100M6.700 9.800h7.100a3.600 3.600 0 0 1 0 7.200h-2.600"/>'],
prev:['#6b7280','<path class="s" stroke-width="2.7" d="M13.800 7.300 9.200 12l4.600 4.700"/>'],
next:['#6b7280','<path class="s" stroke-width="2.7" d="M10.200 7.300l4.600 4.700-4.600 4.700"/>'],
chat:['#3b82e0','<path d="M7.500 6.300h9A2.200 2.200 0 0 1 18.700 8.500v5a2.200 2.200 0 0 1-2.200 2.200h-4.700l-3.300 2.700c-.4.300-1 0-1-.5v-2.200a2.200 2.200 0 0 1-2.200-2.200v-5a2.200 2.200 0 0 1 2.200-2.200z"/>'],
list:['#7d5fe0',[7.700,12,16.300].map(y=>`<circle cx="7.300" cy="${y}" r="1.300"/><rect x="10" y="${y-1.100}" width="8.300" height="2.200" rx="1.100"/>`).join('')],
flip:['#6b7280','<path class="s" stroke-width="2.2" d="M8.700 17.500V7M6 9.500 8.700 6.700l2.700 2.800M15.300 6.500V17M12.600 14.500l2.700 2.800 2.700-2.800"/>'],
prise:['#e5484d','<path d="M12 4.900l5.500 1.900c.3.100.5.4.5.700v4c0 3.500-2.300 6-6 7.600-3.700-1.600-6-4.100-6-7.600v-4c0-.3.200-.6.5-.7z"/>'],
fourche:['#f0702e','<path class="s" stroke-width="2.4" d="M12 18.300v-4.500M7.300 6.500v3a4.300 4.300 0 0 0 4.700 4.300 4.300 4.300 0 0 0 4.700-4.300v-3M12 6v7"/>'],
mat:['#1f9e94','<rect x="11" y="4.300" width="2" height="5" rx=".8"/><rect x="9.500" y="5.700" width="5" height="1.900" rx=".8"/><path d="M12 9.600c1.400-1.600 5.600-1.500 5.600 1.500 0 1.900-1.600 3-1.900 4.600H8.300C8 14.100 6.400 13 6.400 11.100c0-3 4.200-3.100 5.600-1.500z"/><rect x="7.500" y="16.600" width="9" height="2.200" rx="1.100"/>'],
manque:['#ec5f7a','<rect x="5.900" y="8.800" width="12.200" height="3" rx=".9"/><path d="M6.800 12.800h4.500v5.500H8a1.200 1.200 0 0 1-1.200-1.200zM12.700 12.800h4.500v4.300a1.200 1.200 0 0 1-1.200 1.200h-3.300z"/><path class="s" stroke-width="1.7" d="M12 8.300C9 8.300 8.300 5.500 9.800 5.300 11 5.200 12 7 12 8.300c0-1.300 1-3.100 2.200-3 1.500.2.800 3-2.200 3z"/>'],
calcul:['#3b82e0','<path class="s" stroke-width="2.2" d="M12 17.800v-4.300M12 13.500 8 9.300M12 13.500l4-4.200M7.600 12V8.900h3.100M16.400 12V8.900h-3.100"/>']};
Object.assign(DISC,{tactique:['#7d5fe0',DISC.blitz[1]],ouverture:['#a9825a',GLYPH.book],finale:['#1f9e94',DISC.games[1]],matSubi:['#b8433f',DISC.mat[1]],matRate:['#2fa84f',DISC.mat[1]],best:['#2fa84f',GLYPH.best]});
/* Recentrage optique, mesuré sur le dessin rendu : décalage x, y en unités sur 24 */
const NUDGE={'i-tricky':[-.57,.13],'i-inaccuracy':[.72,.13],'i-excellent':[-.3,.1],'i-good':[-.1,-.2],'i-book':[0,-.25],'i-mistake':[-.1,.18],'i-blunder':[0,.18],'d-los':[-.3,0],'d-bullet':[.4,-.45],'d-test':[-1.1,0],'d-undo':[.2,.15],'d-retry':[0,.15],'d-prev':[.35,0],'d-next':[-.35,0],'d-chat':[0,-.2],'d-list':[-.3,0],'d-mat':[0,.35],'d-matSubi':[0,.35],'d-matRate':[0,.35],'d-manque':[0,.5],'d-calcul':[0,-1.2],'d-ouverture':[0,-.25]};
const sym=(id,g)=>`<symbol id="${id}" viewBox="0 0 24 24">${NUDGE[id]?`<g transform="translate(${NUDGE[id]})">${g}</g>`:g}</symbol>`;
document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+Object.keys(GLYPH).map(k=>sym('i-'+k,GLYPH[k])).join('')+Object.keys(DISC).map(k=>sym('d-'+k,DISC[k][1])).join('')+'</defs></svg>');
const disc=(k,l)=>`<em style="--c:${DISC[k][0]}"${l?` role="img" aria-label="${l}"`:''}><svg aria-hidden="true"><use href="#d-${k}"/></svg></em>`;
const badge=c=>`<em style="--c:${CL[c][2]}"><svg aria-hidden="true"><use href="#i-${c}"/></svg></em>`;
const fr=s=>s.replace(/[KQRBN]/g,c=>({K:'R',Q:'D',R:'T',B:'F',N:'C'})[c]);
const key=f=>f.split(' ').slice(0,4).join(' ');
const toUci=m=>m.from+m.to+(m.promotion||'');

/* ---------- moteur ---------- */
let worker,waiter,lines={};
/* Démarré seulement quand une position reste à calculer : rien à charger si tout est déjà analysé */
function boot(){
  const u=f=>new URL(f,location.href).href;
  worker=new Worker(u(FILES.engine)+'#'+encodeURIComponent(u(FILES.wasm)));
  worker.onerror=e=>say("Le moteur d'analyse n'a pas démarré : "+(e.message||'vérifie ta connexion'),true);
  worker.onmessage=({data})=>{
    if(typeof data!=='string')return;
    if(data.startsWith('info')&&data.includes(' pv ')&&!/(upper|lower)bound/.test(data)){
      const m=data.match(/ score (cp|mate) (-?\d+)/),n=+(data.match(/ multipv (\d+)/)?.[1]||1);
      if(m)lines[n]={[m[1]]:+m[2],pv:data.split(' pv ')[1].trim().split(' ').slice(0,8)};
    }else if(data.startsWith('bestmove')&&waiter){const r=waiter;waiter=null;r([lines[1],lines[2]].filter(Boolean))}
  };
  worker.postMessage('uci');worker.postMessage('setoption name MultiPV value 2');worker.postMessage('setoption name Hash value 32');
}
const search=(g,i,depth)=>new Promise(r=>{if(!worker)boot();lines={};waiter=r;
  worker.postMessage(`position fen ${g.fens[0]}${i?' moves '+g.moves.slice(0,i).map(toUci).join(' '):''}`);
  worker.postMessage(`go depth ${depth} movetime ${depth===12?900:depth*250}`)});

/* ---------- parties ---------- */
let games=[],cur=null,ply=0,flip=false,retry=null,ex=null,sel=null,timer=null,user='',level=14,busy=false;
function parse(g){
  if(g.fens)return g;
  const c=new Chess();c.loadPgn(g.pgn);
  g.moves=c.history({verbose:true});g.fens=g.moves.length?[g.moves[0].before,...g.moves.map(m=>m.after)]:[c.fen()];
  const h=c.getHeaders();g.white??={username:h.White||'Blancs',rating:h.WhiteElo};g.black??={username:h.Black||'Noirs',rating:h.BlackElo};
  g.result=h.Result||'*';
  g.ev=store.get('ev:'+level+':'+g.id)||[];theory(g);
  /* déjà analysée : pump() la sautera, sa précision se note donc ici */
  if(done(g))keepAcc(g);
  return g;
}
/* Ouvertures : fichier à part, appliqué dès qu'il arrive */
let BOOK={};
function theory(g){
  g.bk=[];g.opening='';g.an=null;let on=true;
  for(let i=1;i<g.fens.length&&(on||i<40);i++){const b=BOOK[key(g.fens[i])];on=on&&b!==undefined;g.bk[i]=on;if(b)g.opening=frOp(b)}
  return g;
}
fetch(FILES.book).then(r=>r.json()).then(b=>{BOOK=b;for(const g of new Set([...games,cur]))if(g?.fens){theory(g);g.th=g.dg=null}render();drawTrain()}).catch(()=>{});
/* Ce que montre l'échiquier : la partie, ou une variante essayée (ex) */
const view=()=>ex?[ex.g,ex.ply]:[cur,ply];
function variant(from,ucis=[]){
  const c=new Chess(cur.fens[from]),g={id:'ex',tmp:true,white:cur.white,black:cur.black,opening:cur.opening,fens:[cur.fens[from]],moves:[],ev:cur.ev[from]?[cur.ev[from]]:[],bk:[]};
  for(const u of ucis){try{g.moves.push(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}));g.fens.push(c.fen())}catch{break}}
  ex={g,ply:0,from};sel=null;retry=null;
}
function tryMove(m){
  if(!ex)variant(ply);ex.demo=false;
  const g=ex.g,n=ex.ply;g.moves.length=n;g.fens.length=n+1;g.ev.length=Math.min(g.ev.length,n+1);g.bk.length=Math.min(g.bk.length,n+1);
  g.moves.push(m);g.fens.push(m.after);g.bk[n+1]=BOOK[key(m.after)]!==undefined;g.an=null;ex.ply++;sel=null;render();pump();
}
const done=g=>g.fens&&g.ev.filter(Boolean).length===g.fens.length;
/* Résultat d'une position finale, sinon null */
function terminal(g,i){const c=new Chess(g.fens[i]);if(c.isCheckmate())return[{mate:0,pv:[]}];if(c.isStalemate()||c.isInsufficientMaterial())return[{cp:0,pv:[]}];return null}
/* Évaluation à la demande (exercices), prioritaire sur l'analyse des parties */
const jobs=[];let running=null,aborted=false;
const evalPos=(fen,d=12)=>new Promise(cb=>{jobs.push({id:'job',tmp:true,cb,d,fens:[fen],moves:[],ev:[]});if(waiter&&running&&!running.cb&&!aborted){aborted=true;worker.postMessage('stop')}pump()});
async function pump(){
  if(busy)return;busy=true;
  try{for(;;){
    /* pendant une séance, le téléphone est réservé aux exercices */
    const auto=mode==='train'?T&&!T.over?[]:[cur,...games.slice(0,30)]:[ex?.g,cur,...games.slice(0,10)],g=[jobs[0],...auto].find(x=>x&&!x.bad&&!(x.fens&&done(x)));
    if(!g)break;
    try{parse(g)}catch{g.bad=true;continue}
    if(done(g)){keepAcc(g);renderList();drawTips();drawTrain();await new Promise(r=>setTimeout(r));continue}
    let i=0;while(g.ev[i])i++;
    const lv=level,f=g.fens[i],fin=terminal(g,i);running=g;const res=fin||await search(g,i,g.cb?g.d:lv);running=null;
    if(aborted){aborted=false;if(!g.cb&&!fin)continue}
    if(lv!==level||g.fens[i]!==f)continue;
    g.ev[i]=res.length?res:[{cp:0,pv:[]}];g.an=null;
    if(g.cb){if(done(g)){jobs.shift();g.cb(g.ev[0])}continue}
    if(done(g)&&!g.tmp){save(g);keepAcc(g)}
    if(g===cur||g===ex?.g)render();else if(done(g)){renderList();drawTips()}
    if(done(g))drawTrain();
  }}finally{busy=false}
}
/* Précision de chaque partie, gardée pour la liste d'accueil */
let ACC=store.get('acc')||{};
function keepAcc(g){const k=level+':'+g.id;if(ACC[k]||!g.end)return;ACC[k]=[accuracy(g,'w'),accuracy(g,'b')];const K=Object.keys(ACC);if(K.length>150)delete ACC[K[0]];store.set('acc',ACC)}
function save(g){
  const k='ev:'+level+':'+g.id;let idx=(store.get('idx')||[]).filter(x=>x!==k);idx.push(k);
  while(idx.length>150)localStorage.removeItem(idx.shift());
  while(!store.set(k,g.ev)&&idx.length>1){const o=idx.shift();if(o===k)break;try{localStorage.removeItem(o)}catch{break}}
  store.set('idx',idx);
}

/* ---------- évaluation ---------- */
const turn=f=>f.split(' ')[1];
/* chances de gain des Blancs, 0 à 1 */
function win(l,t){let p;if(l.mate!==undefined)p=l.mate>0?1:0;else p=1/(1+Math.exp(-0.00368208*l.cp));return t==='w'?p:1-p}
function evalText(l,t){const s=t==='w'?1:-1;if(l.mate!==undefined)return l.mate===0?(t==='w'?'0-1':'1-0'):(l.mate*s>0?'+':'-')+'M'+Math.abs(l.mate);const v=l.cp*s/100;return(v>0?'+':'')+v.toFixed(2).replace('.',',')}
/* Gain net du camp au trait s'il prend sur la case sq, échanges compris */
function exchange(pos,sq){
  const c=typeof pos==='string'?new Chess(pos):pos,v=c.get(sq);if(!v||v.color===c.turn())return 0;
  const A=c.attackers(sq,c.turn()).map(s=>[VAL[c.get(s).type]||99,s]).sort((a,b)=>a[0]-b[0]);
  for(const[,from]of A){try{c.move({from,to:sq,promotion:'q'})}catch{continue}const r=Math.max(0,VAL[v.type]-exchange(c,sq));c.undo();return r}
  return 0;
}
/* Sacrifice : la pièce jouée, ou une autre laissée en prise, coûte au moins 2 points de matériel net.
   Renvoie 'joue', 'laisse' ou null. */
function sacrifice(m,after){
  if(m.promotion)return null;const gain=VAL[m.captured]||0,c=new Chess(after);
  if(c.isGameOver())return null;
  if(!'pk'.includes(m.piece)&&exchange(after,m.to)-gain>=2)return'joue';
  for(const q of c.board().flat())if(q&&q.color===m.color&&!'pk'.includes(q.type)&&q.square!==m.to&&exchange(after,q.square)-gain>=2)return'laisse';
  return null;
}
/* Évite de refaire ce calcul à chaque nouvelle position analysée */
function sacCache(g,i){const f=g.fens[i+1],c=(g.sc??=[]);if(c[i]?.f!==f)c[i]={f,v:sacrifice(g.moves[i],f)};return c[i].v}
/* Une position vaut au moins ce que donne le coup joué ensuite : corrige les gains que le moteur n'a vus qu'un coup plus tard.
   V : chances des Blancs. S : position dont vient l'évaluation. */
function refine(g){
  const V=[],S=[];
  for(let i=g.fens.length-1;i>=0;i--){
    const e=g.ev[i];if(!e)continue;const t=turn(g.fens[i]);V[i]=win(e[0],t);S[i]=i;
    if(i<g.moves.length&&V[i+1]!==undefined){
      const s=t==='w'?1:-1,same=e[0].pv[0]===toUci(g.moves[i]),alt=same?(e[1]?win(e[1],t):null):V[i];
      if(alt===null||(V[i+1]-alt)*s>=0){V[i]=V[i+1];S[i]=S[i+1]}else V[i]=alt;
    }
  }
  g.V=V;g.S=S;
}
function evalAt(g,i){
  const k=g.S[i],l=g.ev[k][0],t=turn(g.fens[k]);if(l.mate===undefined||k===i)return evalText(l,t);
  const w=(l.mate>0)===(t==='w')?'w':'b';return(w==='w'?'+':'-')+'M'+(Math.abs(l.mate)+g.moves.slice(i,k).filter(m=>m.color===w).length);
}
/* Noms d'ouvertures en français ; une famille inconnue garde son nom avec « Défense », « Attaque »… devant */
const OP={'Sicilian Defense':'Défense sicilienne','Ruy Lopez':'Partie espagnole','French Defense':'Défense française',"Queen's Gambit":'Gambit dame','Italian Game':'Partie italienne','English Opening':'Ouverture anglaise',"King's Gambit":'Gambit du roi',"King's Indian Defense":'Défense est-indienne',"King's Indian Attack":'Attaque est-indienne','Nimzo-Indian Defense':'Défense nimzo-indienne',"Queen's Pawn Game":'Partie du pion dame',"King's Pawn Game":'Partie du pion roi','Semi-Slav Defense':'Défense semi-slave','Slav Defense':'Défense slave','Dutch Defense':'Défense hollandaise','Grünfeld Defense':'Défense Grünfeld',"Queen's Indian Defense":'Défense ouest-indienne','Alekhine Defense':'Défense Alekhine','Indian Defense':'Défense indienne','Old Indian Defense':'Défense vieille-indienne','Bogo-Indian Defense':'Défense bogo-indienne','Scotch Game':'Partie écossaise',"Petrov's Defense":'Défense russe (Petrov)','Four Knights Game':'Partie des quatre cavaliers','Three Knights Opening':'Partie des trois cavaliers','Scandinavian Defense':'Défense scandinave',"Bishop's Opening":'Partie du fou','Vienna Game':'Partie viennoise','Vienna Gambit':'Gambit viennois','Modern Defense':'Défense moderne','Catalan Opening':'Ouverture catalane','Polish Opening':'Ouverture polonaise','Hungarian Opening':'Ouverture hongroise','Center Game':'Partie du centre','Latvian Gambit':'Gambit letton','Danish Gambit':'Gambit danois','English Defense':'Défense anglaise','Lion Defense':'Défense du lion','Elephant Gambit':'Gambit éléphant','Caro-Kann Defense':'Défense Caro-Kann'};
function frOp(n){
  const one=(t,sub)=>{let e='';t=t.replace(/ (Accepted|Declined)$/,(x,y)=>{e=y==='Accepted'?' accepté':' refusé';return''});
    if(OP[t])return OP[t]+e;const m=t.match(/^(.+?)(?:'s)? (Defense|Opening|Game|Attack|Gambit|Variation|System|Countergambit|Counterattack|Line|Formation|Setup)$/);if(!m)return t+e;
    const A={Main:'principale',Classical:'classique',Modern:'moderne',Exchange:'d’échange',Advance:'d’avance',Closed:'fermée',Open:'ouverte',Normal:'normale',Dragon:'du dragon',Symmetrical:'symétrique',Spanish:'espagnole',Orthodox:'orthodoxe',Italian:'italienne',French:'française',English:'anglaise',Russian:'russe',Scotch:'écossaise',Accelerated:'accélérée','Two Knights':'des deux cavaliers','Three Knights':'des trois cavaliers','Four Knights':'des quatre cavaliers','Fried Liver':'Fegatello'}[m[1]]||m[1],
      k={Defense:'défense',Opening:'ouverture',Game:'partie',Attack:'attaque',Gambit:'gambit',Variation:'variante',System:'système',Countergambit:'contre-gambit',Counterattack:'contre-attaque',Line:'ligne',Formation:'formation',Setup:'système'}[m[2]],r=k+' '+(/^(gambit|syst|contre-g)/.test(k)?m[1]:A)+e;return sub?r:r[0].toUpperCase()+r.slice(1)};
  const[f,...v]=n.split(': ');return[f.split(', ').map((x,i)=>one(x,i)).join(', '),...v.length?[v.join(': ').split(', ').map(x=>one(x,1)).join(', ')]:[]].join(' : ');
}
/* Piégeux : l'adversaire n'a qu'une bonne réponse, et ce n'est ni une prise ni un échec */
function trap(g,i){const B=g.ev[i+1];if(!B[1]||!B[0].pv[0])return false;const t=turn(g.fens[i+1]),W=l=>t==='w'?win(l,t):1-win(l,t);if(W(B[0])-W(B[1])<.15)return false;const c=new Chess(g.fens[i+1]),u=B[0].pv[0];if(c.inCheck()||c.get(u.slice(2,4)))return false;try{return!/[+#x]/.test(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san)}catch{return false}}
function analyse(g){
  if(g.an)return g.an;
  refine(g);const mv=[];
  for(let i=0;i<g.moves.length;i++){
    const A=g.ev[i],B=g.ev[i+1];if(!A||!B)break;
    const m=g.moves[i],w=m.color==='w',me=x=>w?x:1-x,u=toUci(m);
    const before=me(g.V[i]),after=me(g.V[i+1]),isBest=A[0].pv[0]===u;
    const loss=isBest?0:Math.max(0,before-after),second=A[1]?me(win(A[1],m.color)):null;
    const prev=mv[i-1],recap=i&&g.moves[i-1].captured&&g.moves[i-1].to===m.to;let c,sac=null;
    if(g.bk[i+1])c='book';
    else if(!A[1]&&isBest)c='forced';
    else if(loss<=.02&&after>=.45&&(second===null||second<.97)&&(sac=sacCache(g,i))&&(sac==='joue'||isBest))c='brilliant';
    else if(isBest)c=second!==null&&before-second>=.15&&!recap?'great':'best';
    else if(loss<=.05&&after>=.3&&trap(g,i))c='tricky';
    else if(loss<=.02)c='excellent';else if(loss<=.05)c='good';
    else if(loss>.1&&prev&&prev.loss>.1&&after>=.4)c='miss';
    else c=loss<=.1?'inaccuracy':loss<=.2?'mistake':'blunder';
    mv.push({c,loss,before,after,sac});
  }
  return g.an=mv;
}
/* Précision : formule publiée par Lichess (moyenne pondérée + moyenne harmonique) */
function accuracy(g,color){
  const an=analyse(g),W=g.fens.map((f,i)=>g.ev[i]?100*g.V[i]:null).filter(x=>x!==null);
  const n=Math.max(2,Math.min(8,Math.floor(an.length/10)));let sw=0,s=0,h=0,k=0;
  an.forEach((m,i)=>{if(g.moves[i].color!==color)return;
    const a=Math.max(1,Math.min(100,103.1668*Math.exp(-0.04354*m.loss*100)-3.1669+1));
    const st=Math.max(0,Math.min(i-n+2,W.length-n)),seg=W.slice(st,st+n),mu=seg.reduce((x,y)=>x+y,0)/seg.length;
    const sd=Math.max(.5,Math.min(12,Math.sqrt(seg.reduce((x,y)=>x+(y-mu)**2,0)/seg.length)));
    sw+=sd;s+=a*sd;h+=1/a;k++});
  return k?((s/sw+k/h)/2).toFixed(1).replace('.',','):'–';
}
/* Niveau joué sur la partie. Formule maison, celle de Chess.com n'est pas publique :
   perte moyenne en centipions -> Elo (3100·e^(-perte/100)), puis moyenne avec le classement réel, d'autant plus que la partie est courte. */
function elo(g,color){
  const cp=p=>p<=0?-1000:p>=1?1000:Math.max(-1000,Math.min(1000,Math.log(p/(1-p))/.00368208));let s=0,n=0;
  analyse(g).forEach((m,i)=>{if(g.moves[i].color!==color||m.c==='book')return;s+=m.loss?Math.max(0,cp(m.before)-cp(m.after)):0;n++});
  if(n<8)return null;
  let e=3100*Math.exp(-s/n/100);const R=+g[color==='w'?'white':'black'].rating;if(R){const w=n/(n+25);e=w*e+(1-w)*R}
  return Math.round(Math.max(100,Math.min(3200,e))/50)*50;
}
/* Thèmes des erreurs d'un joueur */
function themes(g,color){
  const t={prise:[],matSubi:[],matRate:[],temps:[],manque:[],ouverture:[],milieu:[],finale:[]};
  const ck=[...(g.pgn||'').matchAll(/%clk (\d+):(\d+):([\d.]+)/g)].map(x=>x[1]*3600+x[2]*60+ +x[3]);
  analyse(g).forEach((a,i)=>{const m=g.moves[i];if(m.color!==color||!BAD.includes(a.c))return;
    const A=g.ev[i][0],B=g.ev[i+1][0],v=B.pv[0]&&new Chess(g.fens[i+1]).get(B.pv[0].slice(2,4));
    if(B.mate>0)t.matSubi.push(i);else if(v&&VAL[v.type]-(VAL[m.captured]||0)>=2)t.prise.push(i);
    if(A.mate>0&&!(B.mate<=0))t.matRate.push(i);else if(a.c==='miss')t.manque.push(i);
    if(ck.length===g.moves.length&&ck[i]<30)t.temps.push(i);
    const pieces=g.fens[i].split(' ')[0].replace(/[^qrbnQRBN]/g,'').length;
    t[pieces<=6?'finale':+g.fens[i].split(' ')[5]<=10?'ouverture':'milieu'].push(i)});
  return t;
}
const TIPS={
  matSubi:['Tu laisses passer un mat','Avant de jouer, regarde tous les échecs que ton adversaire peut te donner.'],
  prise:['Tu laisses une pièce en prise','Avant chaque coup, vérifie que toutes tes pièces sont défendues, surtout celle que tu viens de bouger.'],
  matRate:['Tu rates un mat','Quand le roi adverse est exposé, examine d’abord tous tes échecs, même ceux qui sacrifient une pièce.'],
  manque:['Tu ne punis pas ses erreurs','Après chaque coup adverse, demande-toi ce qu’il ne défend plus.'],
  temps:['Tu te trompes quand il te reste moins de 30 secondes','Joue plus vite les coups simples du début, ou choisis une cadence plus longue.'],
  ouverture:['Tu perds du terrain dans l’ouverture','Sors tes cavaliers et tes fous, roque tôt, et évite de jouer deux fois la même pièce.'],
  milieu:['Tes erreurs viennent surtout du milieu de partie','Compare toujours deux coups possibles avant de choisir : échecs, prises, puis menaces.'],
  finale:['Tes erreurs viennent surtout de la finale','Active ton roi et pousse tes pions passés. Quelques finales de base rapportent vite des points.']};
function drawTips(){
  if(!cur||$('tips').hidden)return;const g=cur;if(!done(g)){$('tips').innerHTML='<h2>Conseils</h2><p>Ils arrivent dès que l’analyse est finie.</p>';return}
  const t=themes(g,mine(g)),keys=Object.keys(TIPS).filter(k=>t[k].length),main=keys.filter(k=>!['ouverture','milieu','finale'].includes(k)),ph=keys.filter(k=>['ouverture','milieu','finale'].includes(k)).sort((a,b)=>t[b].length-t[a].length)[0];
  const pick=[...main.slice(0,3),...(ph&&main.length<3?[ph]:[])];
  let h='<h2>Conseils pour cette partie</h2>'+(pick.map(k=>`<p><b>${TIPS[k][0]}.</b> ${TIPS[k][1]}</p><p>${t[k].slice(0,5).map(i=>`<button data-p="${i+1}">${g.fens[i].split(' ')[5]}${g.moves[i].color==='w'?'.':'…'} ${esc(fr(g.moves[i].san))}</button>`).join(' ')}</p>`).join('')||'<p>Aucune erreur notable de ta part. Belle partie.</p>');
  const L=user?games.filter(x=>x.tc!=='PGN'&&x.end&&done(x)):[];
  if(L.length>=3){const n={};for(const x of L){x.th||={};const q=x.th[level]??=themes(x,mine(x));for(const k in q)n[k]=(n[k]||0)+q[k].length}
    const top=Object.keys(n).filter(k=>n[k]&&!['ouverture','milieu','finale'].includes(k)).sort((a,b)=>n[b]-n[a])[0];
    if(top)h+=`<h2>Ta priorité du moment</h2><p>Sur tes ${L.length} dernières parties analysées, ce qui revient le plus : <b>${TIPS[top][0].toLowerCase()}</b> (${n[top]} fois). ${TIPS[top][1]}</p>`}
  $('tips').innerHTML=h;
}
/* Question pour Claude, avec les données du moteur pour qu'il ne devine pas */
function question(q){
  const [g,p]=view(),me=mine(cur)==='w'?'Blancs':'Noirs',L=[],opp=me==='Blancs'?'black':'white',R=cur[opp==='white'?'black':'white'].rating;
  const pv=(f,l,t)=>`${evalText(l,t)} : ${sanLine(f,l.pv,6).join(' ')}`;
  L.push(`Tu es mon professeur d'échecs. Réponds en français, simplement${R?`, pour un joueur classé ${R} sur Chess.com`:''}. Appuie-toi sur les données de Stockfish ci-dessous et dis-le si elles ne suffisent pas, plutôt que d'inventer une variante. Notation française (R, D, T, F, C). Évaluations du point de vue des Blancs.`,'',`Ma question : ${q}`,'',`Je joue les ${me}. Ouverture : ${cur.opening||'inconnue'}.`);
  const mv=(x,n,from=0)=>x.moves.slice(0,n).map((m,i)=>(m.color==='w'||!i?x.fens[i].split(' ')[5]+(m.color==='w'?'. ':'… '):'')+fr(m.san)).join(' ');
  L.push('Partie : '+mv(cur,cur.moves.length));
  if(ex)L.push(`J'essaie une variante à partir de la position après ${ex.from} demi-coups : ${mv(g,p)||'(aucun coup)'}`);
  if(p){const m=g.moves[p-1],a=analyse(g)[p-1],A=g.ev[p-1];L.push(`Coup affiché : ${g.fens[p-1].split(' ')[5]}${m.color==='w'?'.':'…'} ${fr(m.san)}${a?` (${CL[a.c][0]})`:''}`,'Position avant ce coup (FEN) : '+g.fens[p-1]);if(A)L.push('Meilleurs choix avant ce coup : '+A.filter(l=>l.pv[0]).map(l=>pv(g.fens[p-1],l,m.color)).join(' | '))}
  L.push('Position affichée (FEN) : '+g.fens[p]);const B=g.ev[p];if(B?.[0].pv[0])L.push('Suite selon Stockfish : '+B.map(l=>pv(g.fens[p],l,turn(g.fens[p]))).join(' | '));
  return L.join('\n');
}
function sanLine(fen,pv,n=5){const c=new Chess(fen),o=[];for(const u of pv.slice(0,n)){try{o.push(fr(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san))}catch{break}}return o}

/* ---------- affichage ---------- */
function say(t,err){$('status').textContent=t;$('status').className=err?'err':''}
const mine=g=>g.black.username.toLowerCase()===user.toLowerCase()?'b':'w';
/* Échiquier simple, pour les exercices */
function grid(fen,{flip,sel,hl=[],c='#ffd60a',arrow,bad,mark}){
  const g=new Chess(fen),b=g.board(),to=new Set(sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[]);let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const r=flip?7-y:y,f=flip?7-x:x,s='abcdefgh'[f]+(8-r),p=b[r][f];
    h+=`<button class="sq${(r+f)%2?' k':''}${hl.includes(s)?' hl':''}${sel===s?' sel':''}${to.has(s)?' to':''}" style="--c:${c}" data-s="${s}" tabindex="${p||to.has(s)?0:-1}" aria-label="${s}${p?' '+NOM[p.type]+(p.color==='w'?' blanc':' noir'):''}">${p?`<img alt="" src="${PIECES[p.color+p.type.toUpperCase()]}">`:''}${mark?.[0]===s?badge(mark[1]):''}${x===0?`<small class="r">${8-r}</small>`:''}${y===7?`<small class="f">${'abcdefgh'[f]}</small>`:''}</button>`}
  return[h,arrow?arrowSvg(arrow,flip,bad):''];
}
/* Remplace seulement les cases modifiées : pas de clignotement ni d'images à redécoder */
function patch(B,h,extra){
  const C=h.split(/(?<=<\/button>)/),O=B.cells;
  if(!O||B.children.length<64)B.innerHTML=h+extra;
  else{C.forEach((x,i)=>{if(x!==O[i])B.children[i].outerHTML=x});if(extra!==B.extra){B.querySelector(':scope>svg')?.remove();B.insertAdjacentHTML('beforeend',extra)}}
  B.cells=C;B.extra=extra;
}
/* Flèches : un coup ou une liste [coup, couleur] ; en équerre pour les cavaliers */
function arrowSvg(L,flip,bad){
  if(typeof L==='string')L=[[L,bad?'#e23b36':'#34a853']];
  const q=s=>{const X=s.charCodeAt(0)-97,Y=8-s[1];return flip?[7.5-X,7.5-Y]:[X+.5,Y+.5]};
  return'<svg viewBox="0 0 8 8">'+L.map(([u,col])=>{const[a,b]=q(u.slice(0,2)),[d,e]=q(u.slice(2,4)),dx=d-a,dy=e-b,kn=Math.abs(dx*dy)===2,[cx,cy]=Math.abs(dx)>Math.abs(dy)?[d,b]:[a,e],[px,py]=kn?[cx,cy]:[a,b],l=Math.hypot(d-px,e-py),ux=(d-px)/l,uy=(e-py)/l,x=d-ux*.4,y=e-uy*.4,sl=Math.hypot(px-a,py-b)||1,sx=a+(kn?(px-a)/sl:ux)*.34,sy=b+(kn?(py-b)/sl:uy)*.34;
    return`<g opacity=".78" fill="${col}"><path fill="none" stroke="${col}" stroke-width=".23" stroke-linejoin="miter" d="M${sx} ${sy}${kn?`L${px} ${py}`:''}L${x} ${y}"/><path d="M${d} ${e}L${x-uy*.27} ${y+ux*.27}L${x+uy*.27} ${y-ux*.27}Z"/></g>`}).join('')+'</svg>';
}
/* Ce que vise la pièce jouée : une cible, sinon les cases du centre */
function aims(m){
  const c=new Chess(m.after),op=m.color==='w'?'b':'w',hit=s=>c.attackers(s,m.color).includes(m.to),v=t=>t==='k'?99:VAL[t];if(m.piece==='k')return[];
  const T=c.board().flat().filter(q=>q&&q.color===op&&hit(q.square)&&(v(q.type)>v(m.piece)||q.type!=='p'&&!c.attackers(q.square,op).length)).sort((a,b)=>v(b.type)-v(a.type)).map(q=>q.square);
  return(T.length?T:'nbp'.includes(m.piece)&&+m.before.split(' ')[5]<=12?['e4','d5','e5','d4'].filter(z=>z!==m.to&&hit(z)&&c.get(z)?.color!==m.color):[]).slice(0,2).map(z=>[m.to+z,'#f0b030']);
}
function glide(B,from,to){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const q=x=>B.querySelector(`[data-s="${x}"]`),A=q(from),Z=q(to),im=Z.querySelector('img');if(!im?.animate)return;
  Z.style.zIndex=4;im.animate([{transform:`translate(${A.offsetLeft-Z.offsetLeft}px,${A.offsetTop-Z.offsetTop}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.3,.7,.2,1)'}).onfinish=()=>Z.style.zIndex='';
}
/* Fait glisser la pièce quand on avance ou recule d'un coup */
let shown={};
function slide(g,p){
  if(retry||shown.g!==g||shown.flip!==flip||Math.abs(p-shown.ply)!==1)return;
  const fwd=p>shown.ply,m=g.moves[fwd?p-1:p];glide($('board'),fwd?m.from:m.to,fwd?m.to:m.from);
}
function drawBoard(){
  const [g,ply]=view(),fen=retry?retry.at?.after||retry.fen:g.fens[ply],c=new Chess(fen),to=new Set((retry?.sel||sel)?c.moves({square:retry?.sel||sel,verbose:true}).map(m=>m.to):[]),b=c.board(),an=analyse(g),m=retry?retry.at:ply?g.moves[ply-1]:null,cl=retry?retry.at&&(retry.ok?'good':retry.wait?null:'miss'):m&&(ex?.best&&ply===1?'best':an[ply-1]?.c);
  let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const r=flip?7-y:y,f=flip?7-x:x,s='abcdefgh'[f]+(8-r),p=b[r][f],hl=m&&(m.from===s||m.to===s);
    h+=`<button class="sq${(r+f)%2?' k':''}${hl?' hl':''}${(retry?retry.sel:sel)===s?' sel':''}${to.has(s)?' to':''}" data-s="${s}" tabindex="${p||to.has(s)?0:-1}" aria-label="${s}${p?' '+NOM[p.type]+(p.color==='w'?' blanc':' noir'):''}"${hl&&cl?` style="--c:${CL[cl][2]}"`:''}>`+
      (p?`<img alt="" src="${PIECES[p.color+p.type.toUpperCase()]}">`:'')+(m&&m.to===s&&cl?badge(cl):'')+(y===7||x===0?(x===0?`<small class="r">${8-r}</small>`:'')+(y===7?`<small class="f">${'abcdefgh'[f]}</small>`:''):'')+'</button>';
  }
  /* jaune : ce que vise le coup ; vert : le meilleur coup ; rouge : la punition */
  let ar='';const e=ply&&!retry?g.ev[ply-1]:null;
  if(retry){const u=retry.at?!retry.ok&&retry.u:retry.arrow;if(u)ar=arrowSvg(u,flip,!!retry.at)}
  else if(m&&cl){
    const L=[],hid=secret(g,ply),a=an[ply-1],B=g.ev[ply]?.[0];
    if(BAD.includes(cl)&&hid){if(B?.pv[0])L.push([B.pv[0],'#e23b36'])}else if(!BAD.includes(cl)&&cl!=='book')L.push(...aims(m));
    if(!hid&&a&&e?.[0].pv[0]&&e[0].pv[0]!==toUci(m)&&cl!=='book'&&!ex?.best&&a.loss>.005)L.push([e[0].pv[0],'#34a853']);
    if(L.length)ar=arrowSvg(L,flip);
  }
  if(h+ar!==shown.html){patch($('board'),h,ar);slide(g,ply)}
  shown={html:h+ar,g,ply,flip};
  const E=g.ev[ply]?.[0],p=E?g.V[ply]*100:50,i=$('bar').querySelector('i'),t=$('bar').querySelector('b');
  i.style.width=p+'%';t.textContent=E&&!retry?evalAt(g,ply):'';t.style.cssText=p>=50?'left:0;color:#1d1d1f':'right:0;color:#fff';
  /* pièces prises par chaque camp */
  const left=k=>b.flat().filter(q=>q&&q.color===k).reduce((a,q)=>(a[q.type]=(a[q.type]||0)+1,a),{}),L={w:left('w'),b:left('b')},adv=k=>Object.keys(VAL).reduce((a,t)=>t==='k'?a:a+VAL[t]*((L[k][t]||0)-(L[k==='w'?'b':'w'][t]||0)),0);
  const took=k=>{const o=k==='w'?'b':'w',S={p:8,n:2,b:2,r:2,q:1};return Object.keys(S).map(t=>`<img alt="" src="${PIECES[o+t.toUpperCase()]}">`.repeat(Math.max(0,S[t]-(L[o][t]||0)))).filter(Boolean).map(x=>`<s>${x}</s>`).join('')+(adv(k)>0?`<small>+${adv(k)}</small>`:'')};
  const pl=(id,k)=>{const g=cur,q=g[k==='w'?'white':'black'];$(id).innerHTML=`<i class="${k==='w'?'':'n'}" role="img" aria-label="${k==='w'?'Blancs':'Noirs'}"></i><span>${esc(q.username)}${q.rating?'<small>'+esc(q.rating)+'</small>':''}</span><u>${took(k)}</u>`};
  pl('top',flip?'w':'b');pl('bot',flip?'b':'w');
}
/* Bulle du coach, la même dans la revue et à l'entraînement */
const bubble=o=>`<div class="bub" role="status">${o.t?`<h2>${o.c?badge(o.c):''}<span>${o.t}</span>${o.pill?`<b class="pill">${o.pill}</b>`:''}</h2>`:''}${o.b||''}</div>`;
/* Coup avec une petite pièce à la place de la lettre */
const FIG={R:['K','Roi'],D:['Q','Dame'],T:['R','Tour'],F:['B','Fou'],C:['N','Cavalier']},fig=san=>{const t=esc(san),f=FIG[t[0]];return f?`<span class="fw"><i class="fg ${f[0]}" role="img" aria-label="${f[1]} "></i>${t.slice(1)}</span>`:t};
document.head.insertAdjacentHTML('beforeend','<style>'+Object.values(FIG).map(([k])=>`.fg.${k}{-webkit-mask-image:url(${PIECES['b'+k]});mask-image:url(${PIECES['b'+k]})}`).join('')+'</style>');
const nb=h=>h.replace(/ ([?!:;%»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
/* Bulle trop longue sur téléphone : « Lire la suite » l'ouvre par-dessus l'échiquier */
const fit=el=>{const b=el.querySelector('.bub');if(b&&b.scrollHeight>b.clientHeight+6&&!b.classList.contains('all'))b.classList.add('cut')};
addEventListener('click',e=>{const b=e.target.closest?.('.bub.cut');if(b&&!e.target.closest('button')){b.classList.remove('cut');b.classList.add('all')}else document.querySelector('.bub.all')?.classList.remove('all')});
const put=(el,h)=>{if(el.h!==h){el.innerHTML=h;el.h=h}};
/* Barre d'actions du bas : [action, libellé, icône, options] ; le bouton principal est à droite */
const bar=(L,k)=>L.filter(Boolean).map(([id,t,ic,o={}])=>`<button data-${k}="${id}"${o.go?' class="go"':o.busy?' class="busy" aria-busy="true"':''}${o.off?' disabled':''}>${ic&&!o.go?disc(ic):''}<span>${t}</span></button>`).join('');
const IS={brilliant:'est brillant',great:'est un très bon coup',tricky:'est un coup piégeux',best:'est le meilleur coup',excellent:'est excellent',good:'est un bon coup',book:'est un coup de théorie',forced:'est le seul coup',inaccuracy:'est une imprécision',miss:'est une occasion manquée',mistake:'est une erreur',blunder:'est une gaffe'};
const pc=x=>Math.round(100*x)+' %',isMine=(g,p)=>g.moves[p-1].color===mine(cur);
/* Ta propre erreur : la solution reste cachée pour que tu puisses la chercher */
const secret=(g,p)=>!ex&&!!p&&isMine(g,p)&&BAD.includes(analyse(g)[p-1]?.c);
const myErrors=()=>analyse(cur).map((m,i)=>BAD.includes(m.c)&&isMine(cur,i+1)?i+1:0).filter(Boolean);
/* Commentaire du coach sur un coup */
function comment(g,p){
  const a=analyse(g)[p-1],m=g.moves[p-1],A=g.ev[p-1][0],B=g.ev[p][0],me=mine(cur),own=m.color===me,k=[a.c,A.pv[0],B.pv[0],me].join();g.cm??=[];
  if(g.cm[p]?.k===k&&g.cm[p].f===g.fens[p])return g.cm[p].t;
  const s=lesson(g.fens[p-1],[toUci(m)],me)[0],say=n=>s.pick.length?s.pick.slice(0,n).map(x=>/^c’est/.test(x)?CAP(x):(own?'Ton coup ':'Il ')+x).join('. ').replace(/\. (Ton coup|Il) /g,'. Il ')+'.':'Un coup de préparation, sans menace immédiate.';let t;
  if(a.c==='book')t=`Un coup connu${g.opening?' : '+g.opening:' des ouvertures'}.`;
  else if(BAD.includes(a.c)&&own){
    /* court : ce qui était en danger, la réponse adverse, la conséquence */
    const z=refute(m,B,me),V=z.n?verdict(g.fens[p-1],z.L.slice(0,z.n),me):B.mate>0?`Résultat : mat en ${B.mate}.`:'',q=z.L[0];
    t=(a.c==='miss'?'Ton adversaire venait de se tromper, et tu n’en as pas profité. ':ignored(g.fens[p-1],A.pv[0],m))+(!q?'':`L’adversaire répond ${q.san}${V&&z.n!==1?`. Au bout, ${V.replace(/Résultat : /,'').replace('mat en','c’est mat en')}`:says(q)+(V?' '+V.replace('Résultat : tu','Tu'):'')}`);
    if(!V)t+=` Tes chances de gain passent de ${pc(a.before)} à ${pc(a.after)}.`;t=t.trim().replace(' était déjà en danger, et ton coup ne règle pas le problème',' reste en danger').replace(/, et reprendre te coûterait trop cher|, que plus rien ne défend/,'');
  }else if(BAD.includes(a.c)){
    const z=B.pv[0]&&lesson(g.fens[p],[B.pv[0]],me)[0];
    t='Ton adversaire se trompe.'+(z?` Tu peux en profiter avec ${z.san}${!z.pick.length?'':/^c’est/.test(z.pick[0])?' : '+z.pick[0]:' : ton coup '+z.pick[0]}.${B.mate>1?` C’est le début d’un mat en ${B.mate}.`:''}`:'');
  }else if(a.c==='brilliant')t=`${a.sac==='joue'?(own?'Tu offres':'Il offre')+' cette pièce':(own?'Tu laisses':'Il laisse')+' une pièce en prise'}, et le calcul montre que ce sacrifice est bon. ${say(1)}`;
  else if(a.c==='great')t='Le seul coup vraiment bon ici. '+say(1);
  else if(a.c==='tricky')t=(own?'Ton adversaire n’a':'Tu n’as')+' qu’une seule bonne réponse, et elle est difficile à voir. '+say(1);
  else t=say(2);
  g.cm[p]={k,f:g.fens[p],t};return t;
}
let drill=false,wantBest=null;
/* Meilleur coup demandé avant la fin de l'analyse : cette position passe devant les autres */
async function needBest(g,i,then){
  if(g.ev[i])return then();
  const w=wantBest={},lv=level;render();const r=await evalPos(g.fens[i],lv);
  if(lv===level&&!g.ev[i]){g.ev[i]=r;g.an=null;if(!g.tmp&&done(g)){save(g);keepAcc(g)}}
  if(wantBest!==w)return;
  wantBest=null;if(g.ev[i])then();else render();
}
function drawCoach(){
  if(screen!=='rev')return;
  const [g,p]=view(),an=analyse(g),end=p>=g.moves.length;let o,acts;
  if(retry){
    const E=drill&&myErrors(),n=E&&E.indexOf(retry.ply)+1;
    o={t:retry.ok?fig(retry.h):retry.at&&!retry.wait?`Pas ${fig(fr(retry.at.san))}`:drill?`Erreur ${n} sur ${E.length}`:'À toi de jouer',c:retry.ok?'best':retry.at&&!retry.wait?'miss':'',b:`<p>${esc(retry.msg)}</p>`};
    acts=retry.ok?[['bst','Voir la suite','show'],['go','Suivant','',{go:1}]]:retry.at&&!retry.wait?[['sol','Solution','sol'],['hint','Indice','hint'],['again','Réessayer','',{go:1}]]:[['quit','Arrêter','undo'],['sol','Solution','sol'],['hint',retry.hint?'Autre indice':'Indice','',{go:1,off:retry.wait||retry.hint>2}]];
  }else if(ex){
    const a=an[p-1],best=ex.best&&p===1,E=g.ev[p]?.[0];
    if(!p)o={t:'Et si…',b:`<p>${g.moves.length?'Regarde la suite, ou joue un autre coup.':'Touche une pièce, puis sa case d’arrivée. Tu joues les deux camps.'}</p>`};
    else{const m=g.moves[p-1];
      o=ex.demo?{t:fig(fr(m.san)),b:`<p>${esc(lesson(g.fens[p-1],[toUci(m)],mine(cur))[0].text)}</p>`}:best?{t:`${fig(fr(m.san))} ${IS.best}`,c:'best',b:`<p>${ply&&toUci(m)===toUci(cur.moves[ply-1])?(m.color===mine(cur)?'C’est ce que tu as joué. ':'C’est ce que ton adversaire a joué. '):''}${esc(lesson(g.fens[0],[toUci(m)],mine(cur))[0].pick.map(CAP).join('. ')||'Un coup de préparation, sans menace immédiate')}.</p>`}
      :a?{t:`${fig(fr(m.san))} ${IS[a.c]}`,c:a.c,b:`<p>${esc(comment(g,p))}</p>`}:{t:fig(fr(m.san)),b:'<p>Je regarde ce coup…</p>'};
      if(E)o.pill=evalAt(g,p)}
    acts=[[ex.demo?'bst':'rep','Meilleur','best',{off:!ex.demo&&(E?!E.pv[0]:new Chess(g.fens[p]).isGameOver())}],['back','Revenir','',{go:1}]];
  }else if(!p){
    o={t:esc(g.opening||'Début de la partie'),b:`<p>${done(g)?'Avance coup par coup : je commente chaque coup. Tu peux aussi jouer tes idées directement sur l’échiquier.':'L’analyse est en cours, tu peux déjà avancer.'}</p>`};
    acts=[['bst','Meilleur','best'],['next','Suivant','',{go:1}]];
  }else{
    const a=an[p-1],m=g.moves[p-1];
    if(!a)o={t:fig(fr(m.san)),b:'<p>Ce coup est encore en cours d’analyse.</p>'};
    else o={t:`${fig(fr(m.san))} ${IS[a.c]}`,c:a.c,pill:evalAt(g,p),b:`<p>${esc(comment(g,p))}</p>`};
    /* « Meilleur » reste toujours là, à la même place ; les autres seulement sur une erreur */
    const err=a&&BAD.includes(a.c);
    acts=[['bst','Meilleur','best'],err&&g.ev[p][0].pv[0]&&['show','Pourquoi','show'],a&&secret(g,p)&&['redo','Réessayer','retry'],end?['fin','Terminer','',{go:1}]:['next','Suivant','',{go:1}]];
  }
  if(wantBest){o={t:'Un instant…',b:'<p>Je cherche le meilleur coup.</p>'};for(const a of acts)if(a&&a[2]==='best')a[3]={busy:1}}
  put($('coach'),nb(bubble(o)));fit($('coach'));put($('acts'),bar(acts,'a'));{const n=acts.filter(Boolean).length;$('acts').dataset.n=n>1?n:'s'}$('sprev').disabled=!!retry||!p&&!ex;$('snext').hidden=!ex;$('snext').disabled=end;
}
/* Notes d'un joueur : ouverture, tactique (il y avait une prise, un échec ou un seul bon coup à trouver), stratégie (le reste), finale */
function phases(g,color){
  const S=[[],[],[],[]];analyse(g).forEach((m,i)=>{if(g.moves[i].color!==color)return;const A=g.ev[i],n=g.fens[i].split(' ')[0].replace(/[^qrbnQRBN]/g,'').length;let tac=A[0].mate>0;
    if(!tac&&A[0].pv[0]){const c=new Chess(g.fens[i]),u=A[0].pv[0];tac=!!c.get(u.slice(2,4))||!!A[1]&&Math.abs(win(A[0],color)-win(A[1],color))>=.15;if(!tac)try{tac=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san.includes('+')}catch{}}
    const op=+g.fens[i].split(' ')[5]<=10;if(op)S[0].push(m.loss);if(n<=6)S[3].push(m.loss);if(tac)S[1].push(m.loss);else if(!op&&n>6)S[2].push(m.loss)});
  return S.map(L=>{if(!L.length)return null;const x=L.reduce((a,b)=>a+b,0)/L.length;return x<=.01?'best':x<=.025?'excellent':x<=.045?'good':x<=.075?'inaccuracy':x<=.12?'mistake':'blunder'});
}
function sumSay(g){
  const me=mine(g),r=g.result,won=r===(me==='w'?'1-0':'0-1'),lost=r===(me==='w'?'0-1':'1-0'),E=myErrors(),an=analyse(g);
  if(g.id==='demo')return{b:'<p>Une partie célèbre pour essayer. Entre ton pseudo dans les réglages pour voir tes propres parties.</p>'};
  const worst=E.slice().sort((a,b)=>an[b-1].loss-an[a-1].loss)[0],A=parseFloat(accuracy(g,me).replace(',','.'))||0;
  return{b:`<p>${won?'Victoire !':lost?'Défaite, mais utile.':'Partie nulle.'} ${A>=85?'Tu as joué avec beaucoup de précision.':A>=70?'Une partie solide dans l’ensemble.':'Il y a de quoi progresser dans cette partie.'} ${worst?`Le moment clé : ${g.fens[worst-1].split(' ')[5]}${me==='w'?'.':'…'} ${fig(fr(g.moves[worst-1].san))}.`:'Aucune erreur notable de ta part.'}</p>`};
}
function drawSum(){
  const [g,pl]=screen==='rev'?view():[cur,0],an=analyse(g),n=g.ev.filter(Boolean).length,ok=done(g);
  if(screen==='sum'){
    put($('sumc'),nb(bubble(ok?sumSay(g):{b:`<p>J’analyse ta partie : ${n} positions sur ${g.fens.length}. Tu peux déjà commencer.</p>`})));
    put($('acts'),bar([['start','Commencer la revue','',{go:1}]],'a'));$('acts').dataset.n='s';
    const nm=k=>esc(g[k==='w'?'white':'black'].username),el=k=>ok&&elo(g,k),row=(l,a,c,b)=>`<tr><th scope="row"><span>${l}</span></th><td>${a}</td><td>${c}</td><td>${b}</td></tr>`,P=ok?[phases(g,'w'),phases(g,'b')]:null;
    const pw=k=>`<span class="nm">${nm(k)}</span>`;
    put($('acc'),row('Joueurs',pw('w'),'',pw('b'))+row('Précision',`<b class="box"><i>${ok?accuracy(g,'w'):'…'}</i></b>`,'',`<b class="box n"><i>${ok?accuracy(g,'b'):'…'}</i></b>`));
    put($('counts'),Object.keys(CL).map(c=>{const q=k=>an.filter((m,i)=>m.c===c&&g.moves[i].color===k).length,x=v=>`<span style="--c:${CL[c][2]}">${v}</span>`;return row(CL[c][0],x(q('w')),badge(c),x(q('b')))}).join(''));
    put($('rate'),row('Niveau de jeu',`<b class="box"><i>${el('w')||'–'}</i></b>`,'',`<b class="box n"><i>${el('b')||'–'}</i></b>`));
    put($('phase'),P?['Ouverture','Tactique','Stratégie','Finale'].map((l,i)=>row(l,P[0][i]?badge(P[0][i]):'–','',P[1][i]?badge(P[1][i]):'–')).join(''):'');$('adv').hidden=!ok;$('drill').hidden=!ok||!myErrors().length;
    $('prog').hidden=ok;$('prog').firstElementChild.style.width=100*n/g.fens.length+'%';
    const N=Math.max(1,g.fens.length-1),X=i=>i/N*100,pts=[];g.fens.forEach((f,i)=>{if(g.ev[i])pts.push([X(i),100-100*g.V[i]])});
    $('graph').setAttribute('viewBox','0 0 100 100');$('graph').setAttribute('preserveAspectRatio','none');
    $('graph').innerHTML=(pts.length?`<path fill="#f5f5f7" d="M0 100L${pts.map(p=>p.join(' ')).join('L')}L${pts.at(-1)[0]} 100Z"/>`:'')+'<path d="M0 50H100" stroke="#8e8e93" stroke-width="1.5" fill="none" vector-effect="non-scaling-stroke"/>'+
      an.map((m,i)=>['mistake','blunder','miss','brilliant','great','tricky'].includes(m.c)?`<path d="M${Math.min(98.3,Math.max(1.7,pts[i+1][0]))} ${Math.min(93,Math.max(7,pts[i+1][1]))}h.001" stroke="${CL[m.c][2]}" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`:'').join('');
  }
  if(screen!=='rev')return;
  const key=['brilliant','great','tricky','miss','mistake','blunder','inaccuracy'],B=$('strip');let h='',num=+g.fens[0].split(' ')[5];
  /* bande de coups sous l'échiquier */
  put(B,g.moves.map((m,i)=>`<button data-p="${i+1}" class="${pl===i+1?'on':''}">${m.color==='w'||!i?`<small>${g.fens[i].split(' ')[5]}${m.color==='w'?'.':'…'}</small> `:''}${an[i]&&key.includes(an[i].c)?badge(an[i].c):''}<b>${fig(fr(m.san))}</b></button>`).join(''));
  const on=B.querySelector('.on');B.scrollLeft=on?on.offsetLeft-B.clientWidth/2+on.clientWidth/2:0;
  if($('mv').hidden||ex)return;
  g.moves.forEach((m,i)=>{if(m.color==='w'||!i)h+=`<span>${num}.</span>`;if(!i&&m.color==='b')h+='<span>…</span>';
    h+=`<button data-p="${i+1}" class="${ply===i+1?'on':''}">${an[i]?badge(an[i].c):''}<span class="mv">${fig(fr(m.san))}</span></button>`;if(m.color==='b')num++});
  const top=$('moves').scrollTop;put($('moves'),h);$('moves').scrollTop=top;
  const o=$('moves').querySelector('.on');if(o&&o.offsetParent){const box=$('moves'),y=o.offsetTop;if(y<box.scrollTop||y>box.scrollTop+box.clientHeight-40)box.scrollTop=y-100}
}
{const V=$('views').querySelectorAll('button');['games','train','set'].forEach((k,i)=>V[i].querySelector('em').outerHTML=disc(k));for(const e of $('opt').querySelectorAll('[data-d]'))e.outerHTML=disc(e.dataset.d)}
const RES={Victoire:'win','Défaite':'los',Nulle:'nul'},TK={Bullet:'bullet',Blitz:'blitz',Rapide:'rapid','Différé':'daily'};
const info=g=>{const w=mine(g)==='w',me=w?'white':'black',op=w?'black':'white',r=g[me].result,res=!r?'':r==='win'?'Victoire':g[op].result==='win'?'Défaite':'Nulle';return{w,me,op,res,ac:ACC[level+':'+g.id]?.[w?0:1]}};
/* Position finale en miniature, vue de ton côté */
function mini(g,w){
  const b=new Chess(g.fens.at(-1)).board(),m=g.moves.at(-1);let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const r=w?y:7-y,f=w?x:7-x,p=b[r][f],s='abcdefgh'[f]+(8-r);h+=`<i class="${(r+f)%2?'k':''}${m&&(m.from===s||m.to===s)?' hl':''}">${p?`<img alt="" src="${PIECES[p.color+p.type.toUpperCase()]}">`:''}</i>`}
  return`<span class="mini" aria-hidden="true">${h}</span>`;
}
function dayName(t){const d=new Date(t*1000),n=new Date(),k=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);
  return k<1?'Aujourd’hui':k<2?'Hier':CAP(d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}
function renderList(){
  if(screen!=='home')return;
  const g0=games[0],F=games.filter(g=>g.end&&info(g).res);
  if(!user||!g0)put($('hero'),`<div class="card wel">${disc('games')}<h2>Bienvenue</h2><p>Entre ton pseudo Chess.com : je récupère tes parties et je les commente avec toi.</p><button class="go" data-h="set">Entrer mon pseudo</button></div>`);
  else{let i=info(g0);
    put($('hero'),nb(`<div class="card last">${g0.fens?mini(g0,i.w):''}<div><p class="ey">Dernière partie</p><h2>${i.res?disc(RES[i.res]):''}${i.res||'Terminée'}</h2><p>contre <b>${esc(g0[i.op].username)}</b>${g0[i.op].rating?` <small>${esc(g0[i.op].rating)}</small>`:''}</p><p class="pc">${i.ac?`<b>${i.ac} %</b> de précision`:g0.bad?'Partie illisible':'Analyse en cours…'}</p></div><button class="go" data-h="last">Voir le bilan</button></div>`))}
  /* forme : dernières parties de la cadence la plus récente */
  const S=F.filter(g=>g.tc===F[0].tc).slice(0,10);let f='';
  if(user&&S.length>1){const R=S.map(g=>+g[info(g).me].rating),d=R[0]-R.at(-1),n=k=>S.filter(g=>info(g).res===k).length,pl=(v,a)=>v+' '+a+(v>1?'s':'');
    f=`<div class="card form"><div class="ft">${TK[S[0].tc]?disc(TK[S[0].tc]):''}<div><b>${esc(S[0].tc)}</b><small>${S.length} dernières parties</small></div>${R[0]?`<u><b>${R[0]}</b>${d?`<small class="${d>0?'up':'dn'}">${d>0?'+':'−'}${Math.abs(d)}</small>`:''}</u>`:''}</div><div class="fr" role="img" aria-label="${pl(n('Victoire'),'victoire')}, ${pl(n('Nulle'),'nulle')}, ${pl(n('Défaite'),'défaite')}">${S.slice().reverse().map(g=>disc(RES[info(g).res])).join('')}</div></div>`}
  put($('form'),f);
  let day,h='';games.forEach((g,i)=>{const {op,res,ac,w}=info(g),d=g.end?dayName(g.end):g.id==='demo'?'Pour essayer':'Partie importée';
    if(d!==day){h+=`${day?'</div>':''}<h2 class="sec">${d}</h2><div class="gl">`;day=d}
    h+=`<button data-g="${i}">${disc(RES[res]||'games',res||'Partie')}<span><b>${esc(g[op].username)}</b><small>${esc([g[op].rating,g.tc,g.end&&(w?'Blancs':'Noirs'),g.bad?'illisible':''].filter(Boolean).join(' · '))}</small></span>${ac?`<u><b>${ac} %</b><small>précision</small></u>`:''}<svg class="i" viewBox="0 0 24 24"><path d="M9.500 6l6 6-6 6"/></svg></button>`});
  put($('list'),nb(h+(day?'</div>':'')));
}
const isSaved=g=>g.fens?done(g):(store.get('idx')||[]).includes('ev:'+level+':'+g.id);
function render(){renderList();if(!cur)return;if(screen==='rev'||screen==='sum')drawBoard();drawCoach();drawSum();if(screen==='rev')drawTips()}
/* ---------- écrans : home (liste), sum (bilan), rev (revue), train (entraînement), ex (séance) ---------- */
let screen='home';
function route(s){
  if(s==='ex'&&!T)s='train';if((s==='sum'||s==='rev')&&!cur)s='home';
  stop();if(screen==='ex'&&s==='train'){T=null;$('train').innerHTML=''}
  if(s==='sum'){ply=0;retry=ex=sel=null;drill=false}
  screen=s;document.body.dataset.s=s;mode=s==='train'||s==='ex'?'train':'games';
  document.querySelector('main').hidden=mode==='train';$('train').hidden=mode!=='train';
  $('ttl').textContent={home:'Mes parties',sum:'Bilan de la partie',rev:'Revue de la partie',train:'Entraînement',ex:'Séance'}[s];$('bk').hidden=s==='home'||s==='train';$('hr').hidden=s!=='rev';$('bk').classList.toggle('x',s==='sum');$('bk').setAttribute('aria-label',s==='sum'?'Fermer':'Retour');document.body.classList.remove('more');
  for(const b of $('views').querySelectorAll('[data-m]'))b.setAttribute('aria-current',b.dataset.m===(mode==='train'?'train':'games')?'page':'false');
  scrollTo(0,0);if(s==='ex')drawEx();else if(s==='train')drawTrain();else render();pump();
}
const show=s=>{if(s!==screen)history.pushState({s},'');route(s)};
addEventListener('popstate',e=>route(e.state?.s||'home'));
function open(g){try{parse(g)}catch{g.bad=true;say('Cette partie est illisible.',true);renderList();return}
  cur=g;ply=0;retry=ex=sel=null;drill=false;stop();flip=mine(g)==='b';render();pump()}
function go(n){if(!cur)return;wantBest=null;retry=ex=sel=null;ply=Math.max(0,Math.min(cur.moves.length,n));render()}
function stop(){clearInterval(timer);timer=null;wantBest=null}

/* ---------- Chess.com ---------- */
const TC={bullet:'Bullet',blitz:'Blitz',rapid:'Rapide',daily:'Différé'};let loading=false;
async function api(u){const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Object.assign(new Error(r.status),{status:r.status});return r.json()}
/* Dernières parties gardées sur l'appareil : affichées tout de suite au rechargement */
const slim=p=>({username:p.username,rating:p.rating,result:p.result});
const keep=()=>store.set('games',{u:user,g:games.filter(g=>g.end).map(g=>({id:g.id,pgn:g.pgn,white:slim(g.white),black:slim(g.black),end:g.end,tc:g.tc}))});
function recall(){const k=store.get('games');if(k?.u!==user||!k.g?.length)return false;games=k.g;open(games[0]);return true}
async function load(first){
  if(!user||loading)return;loading=true;const who=user;
  if(first)say(games.length?'Mise à jour…':'Récupération de tes parties…');
  try{
    const {archives}=await api(`https://api.chess.com/pub/player/${encodeURIComponent(who.toLowerCase())}/games/archives`);
    let raw=[];for(const u of archives.slice(-6).reverse()){raw=raw.concat((await api(u)).games.filter(g=>g.rules==='chess'&&g.pgn).reverse());if(raw.length>=30||!first&&raw.length)break}
    if(who!==user)return;
    raw.sort((a,b)=>b.end_time-a.end_time);
    const old=new Map(games.map(g=>[g.id,g])),fresh=raw.map(g=>({id:g.uuid||g.url,pgn:g.pgn,white:g.white,black:g.black,end:g.end_time,tc:TC[g.time_class]||g.time_class})).filter(g=>!old.has(g.id));
    games=[...fresh,...games].sort((a,b)=>(b.end||0)-(a.end||0)).slice(0,30);
    if(fresh.length)keep();
    if(!games.length)say('Aucune partie trouvée pour ce pseudo.');
    else{say(`Vérifié à ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})} · `);$('status').insertAdjacentHTML('beforeend','<button id="late">Partie manquante ?</button>')}
    if(fresh.length&&screen==='home')open(games[0]);else renderList();
    pump();
  }catch(e){say(e.status===404?"Chess.com ne connaît pas ce pseudo.":e.status===429?'Chess.com demande de ralentir. Nouvel essai dans une minute.':'Chess.com ne répond pas (connexion coupée, ou accès refusé par sa protection anti-robots). Nouvel essai dans une minute.',true)}
  finally{loading=false;if(who!==user)load(true)}
}

/* ---------- commandes ---------- */
$('f').onsubmit=e=>{e.preventDefault();const u=$('user').value.trim().replace(/^.*\/member\//,'').replace(/^@/,'');if(!u)return;user=u;$('user').value=u;$('user').blur();$('set').close();store.set('user',u);games=[];recall();load(true)};
$('status').onclick=e=>{if(e.target.id==='late'){$('set').showModal();$('pgnbox').scrollIntoView({block:'start'})}};
$('refresh').onclick=()=>{$('set').close();load(!games.length)};
$('pgn').oninput=()=>$('pgn').setCustomValidity('');
$('gear').onclick=()=>$('set').showModal();$('close').onclick=()=>$('set').close();$('set').onclick=e=>{if(e.target===$('set'))$('set').close()};
const tab=id=>{for(const t of $('tabs').children){const on=t.id===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;$(t.getAttribute('aria-controls')).hidden=!on}if(cur){drawSum();drawTips()}};
$('tabs').onclick=e=>{const t=e.target.closest('[role=tab]');if(t)tab(t.id)};
$('tabs').onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;e.stopPropagation();const L=[...$('tabs').children],t=L[(L.indexOf(document.activeElement)+d+3)%3];tab(t.id);t.focus()};
$('lvl').onchange=e=>{T=null;level=+e.target.value;ex=sel=null;store.set('lvl',level);for(const g of games.concat(cur||[]))if(g.fens){g.ev=store.get('ev:'+level+':'+g.id)||[];g.an=null}render();pump()};
$('paste').onclick=()=>{const p=$('pgn').value.trim();if(!p)return;let h=0;for(const c of p)h=(h*31+c.charCodeAt(0))|0;const g={id:'pgn'+h,pgn:p,tc:'PGN'};try{parse(g);if(!g.moves.length)throw 0}catch{$('pgn').setCustomValidity(/^\S*(https?:|chess\.com)\S*$/.test(p)?'C’est un lien. Il me faut le texte de la partie (PGN), avec les coups.':'Ce PGN est illisible.');$('pgn').reportValidity();return}games=[g,...games.filter(x=>x.id!==g.id)];$('set').close();open(g);show('sum')};
$('list').onclick=e=>{const b=e.target.closest('[data-g]');const g=b&&games[b.dataset.g];if(g){open(g);if(!g.bad)show('sum')}};
$('hero').onclick=e=>{const h=e.target.dataset.h;if(h==='set')$('set').showModal();if(h==='last'){open(games[0]);if(!games[0].bad)show('sum')}};
$('bk').onclick=()=>history.back();
$('strip').onclick=e=>{const b=e.target.closest('[data-p]');if(b){stop();step(+b.dataset.p)}};
$('sprev').onclick=()=>{stop();ACT.prev()};$('snext').onclick=()=>{stop();ACT.next()};
$('drill').onclick=()=>ACT.drill();
$('hg').onclick=()=>$('opt').showModal();
$('moves').onclick=e=>{const b=e.target.closest('[data-p]');if(b)go(+b.dataset.p)};
$('graph').onclick=e=>{const r=$('graph').getBoundingClientRect();const n=Math.round((e.clientX-r.left)/r.width*(cur.fens.length-1));show('rev');go(n)};
const step=n=>{if(!ex)return go(n);wantBest=null;ex.ply=Math.max(0,Math.min(ex.g.moves.length,n));sel=null;render()};
const nav={first:()=>step(0),prev:()=>step(view()[1]-1),next:()=>step(view()[1]+1),last:()=>step(1e9),flip:()=>{flip=!flip;render()},play:()=>{if(timer)return stop();timer=setInterval(()=>{const [g,p]=view();if(p>=g.moves.length)return stop();step(p+1)},1000);}};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!cur||screen!=='rev'||$('set').open||$('opt').open)return;const n={ArrowLeft:'prev',ArrowRight:'next',Home:'first',End:'last'}[e.key];if(n){e.preventDefault();stop();nav[n]()}});
/* Réessayer : l'élève cherche mieux, et le coach explique ce qui ne va pas */
function startRetry(p){stop();ex=sel=null;ply=p;retry={ply:p,fen:cur.fens[p-1],hint:0,msg:`Tu avais joué ${fr(cur.moves[p-1].san)}. Trouve mieux.`};render()}
function nextRetry(){const n=myErrors().find(p=>p>retry.ply);if(!drill){const p=retry.ply;retry=null;return go(p+1)}if(n)return startRetry(n);history.back()}
const ACT={start:()=>show('rev'),drill:()=>{const E=myErrors();show('rev');drill=true;startRetry(E[0])},menu:()=>$('opt').showModal(),
  next:()=>step(view()[1]+1),prev:()=>ex&&!ex.ply?go(ex.from):step(view()[1]-1),fin:()=>history.back(),redo:()=>startRetry(ply),back:()=>go(ply),quit:()=>{drill=false;go(ply)},
  bst:()=>{stop();const f=Math.max(0,(retry?retry.ply:ply)-1);needBest(cur,f,()=>{variant(f,cur.ev[f][0].pv);ex.ply=1;ex.best=true;if(ply)ply=f+1;render();pump()})},
  show:()=>{stop();variant(ply,cur.ev[ply][0].pv.slice(0,5));ex.demo=true;render();pump();setTimeout(()=>{if(ex?.demo&&!timer){step(1);nav.play()}},500)},
  rep:()=>{const [g,p]=view();stop();needBest(g,p,()=>{const u=g.ev[p][0].pv[0],c=new Chess(g.fens[p]);if(u)tryMove(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}))})},
  again:()=>{retry.at=null;retry.msg='Cherche un autre coup.';render()},go:()=>nextRetry(),
  sol:()=>{if(drill){const R=retry,E=cur.ev[R.ply-1][0],c=new Chess(R.fen),u=E.pv[0];R.at=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});R.ok=true;R.h='La solution : '+fr(R.at.san);R.msg=lesson(R.fen,[u],mine(cur))[0].text;render()}else ACT.bst()},
  hint:()=>{const R=retry,u=cur.ev[R.ply-1][0].pv[0];R.at=null;R.hint++;const k=mainFact(facts(R.fen,u).F)?.[0];R.sel=R.hint>1?u.slice(0,2):null;R.arrow=R.hint>2?u:null;
    R.msg=R.hint>2?'La flèche te montre le coup. Joue-le.':R.hint>1?'C’est la pièce surlignée qui doit jouer. Où ?':GUIDE[k]||'Compare d’abord les échecs, puis les captures, puis les menaces.';render()}};
$('acts').onclick=$('coach').onclick=e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&cur)ACT[b.dataset.a]()};
$('opt').onclick=e=>{const o=e.target.closest('[data-o]')?.dataset.o;if(e.target!==$('opt')&&!o)return;$('opt').close();if(!o||o==='x')return;
  if(/^t-/.test(o)){document.body.classList.add('more');tab(o);$('side').scrollIntoView({behavior:'smooth'})}else nav[o]()};
$('tips').onclick=e=>{const b=e.target.closest('[data-p]');if(b){go(+b.dataset.p);$('board').scrollIntoView({block:'center'})}};
$('chips').onclick=e=>{if(e.target.dataset.q){$('q').value=e.target.dataset.q;$('q').focus()}};
$('ask').onclick=e=>{
  const q=$('q').value.trim();if(!cur||!q){e.preventDefault();$('asked').textContent='Écris d’abord ta question.';return}
  const t=question(q);$('ask').href='https://claude.ai/new?q='+encodeURIComponent(t);
  const ok=()=>$('asked').textContent='Question copiée aussi : si Claude s’ouvre vide, colle-la.';
  try{navigator.clipboard.writeText(t).then(ok,()=>{})}catch{}};
$('board').onclick=e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(!cur||!s||retry?.ok)return;
  if(!retry){stop();const [g,n]=view(),c=new Chess(g.fens[n]),p=c.get(s);
    if(p&&p.color===c.turn()){sel=sel===s?null:s;return render()}
    if(!sel)return;try{tryMove(c.move({from:sel,to:s,promotion:'q'}))}catch{sel=null;render()}return}
  if(retry.wait)return;if(retry.at){retry.at=null;retry.msg='Cherche un autre coup.'}
  const c=new Chess(retry.fen),p=c.get(s);if(p&&p.color===c.turn()){retry.sel=s;return render()}
  if(!retry.sel)return;let m;try{m=c.move({from:retry.sel,to:s,promotion:'q'})}catch{retry.sel=null;return render()}
  checkRetry(m)};
async function checkRetry(m){
  const R=retry,E=cur.ev[R.ply-1],t=m.color,u=toUci(m),W=l=>{const v=win(l,t);return t==='w'?v:1-v},top=W(E[0]);let good=E.some(l=>l.pv[0]===u&&top-W(l)<=.02),e=null;
  R.sel=R.arrow=null;R.at=m;
  if(!good){R.wait=true;R.msg='Je regarde ton coup…';render();e=(await evalPos(m.after))[0];if(retry!==R)return;R.wait=false;const v=win(e,turn(m.after));good=top-(t==='w'?v:1-v)<=.03}
  if(good){R.ok=true;R.h=`${fr(m.san)} ${E[0].pv[0]===u?IS.best:IS.good}`;R.msg=lesson(R.fen,[u],mine(cur))[0].text}
  else{const z=refute(m,e,t);R.u=z.u;R.msg=(ignored(R.fen,E[0].pv[0],m)+z.why)||'Ce coup laisse passer la bonne occasion.'}
  render();
}

/*EXPLAIN*/
/*TRAIN*/
/* ---------- démarrage ---------- */
level=store.get('lvl')||14;$('lvl').value=level;user=store.get('user')||'';$('user').value=user;
const demo={id:'demo',tc:'Exemple',pgn:'[White "Paul Morphy"]\n[Black "Duc de Brunswick"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0'};
history.replaceState({s:'home'},'');route('home');
if(user){recall();load(true)}else{games=[demo];open(demo);say('Exemple : entre ton pseudo pour voir tes parties');$('set').showModal()}
setInterval(()=>{if(!document.hidden)load(false)},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(false)});
if('serviceWorker'in navigator&&location.protocol!=='file:')addEventListener('load',()=>setTimeout(()=>navigator.serviceWorker.register('sw.js').catch(()=>{}),1500));
}
