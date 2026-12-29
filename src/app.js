{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const CL={brilliant:['Brillant','!!','#12b3b8'],great:['Très bon coup','!','#3f7fe0'],best:['Meilleur coup','★','#2fa84f'],excellent:['Excellent','','#4fae63'],good:['Bon','','#7fa886'],book:['Théorie','','#a27d56'],forced:['Forcé','','#8e8e98'],inaccuracy:['Imprécision','?!','#eeb01c'],miss:['Occasion manquée','','#f0647a'],mistake:['Erreur','?','#f28a2e'],blunder:['Gaffe','??','#e23b36']};
const BAD=['inaccuracy','miss','mistake','blunder'],VAL={p:1,n:3,b:3,r:5,q:9,k:99};
const NOM={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
/* Icônes dessinées, 24 x 24, en blanc sur la couleur de la note */
const bang=x=>`<path d="M${x-1.9} 6.900a1.900 1.900 0 0 1 3.800 0l-.75 6.500a1.150 1.150 0 0 1-2.300 0z"/><circle cx="${x}" cy="17.300" r="1.700"/>`;
const ask=x=>`<path class="s" stroke-width="2.300" d="M${x-2.500} 8.500a2.600 2.600 0 1 1 4 2.200c-1 .7-1.500 1.200-1.500 2.500"/><circle cx="${x}" cy="17.300" r="1.600"/>`;
const GLYPH={brilliant:bang(9)+bang(15),great:bang(12),best:'<path stroke="#fff" stroke-width="1.200" stroke-linejoin="round" d="M12 5.300l2.050 4.250 4.650.62-3.400 3.250.85 4.630L12 15.800l-4.150 2.250.85-4.630-3.400-3.250 4.650-.62z"/>',
excellent:'<rect x="5.600" y="10.800" width="2.900" height="7.200" rx="1"/><path d="M9.700 11.300l2.500-5.200c.4-.9 2.300-.6 2.300 1.100v2.700h2.700c1.100 0 1.900 1 1.700 2.100l-.9 4.500c-.2.900-.9 1.500-1.800 1.500H9.700z"/>',
good:'<path class="s" stroke-width="2.700" d="M7.300 12.500l3.300 3.300 6.300-7.200"/>',
book:'<path d="M11.400 8.300C9.900 7.200 7.900 6.900 6 7a.8.8 0 0 0-.8.8v7.600c0 .5.4.8.8.8 1.900-.1 3.900.2 5.400 1.300zM12.600 8.300C14.100 7.200 16.100 6.900 18 7a.8.8 0 0 1 .8.8v7.600c0 .5-.4.8-.8.8-1.900-.1-3.900.2-5.400 1.300z"/>',
forced:'<path class="s" stroke-width="2.500" d="M6.800 12h9.800M12.800 7.800L17 12l-4.200 4.200"/>',inaccuracy:ask(8.700)+bang(15.600),miss:'<path class="s" stroke-width="2.700" d="M8.300 8.300l7.400 7.400M15.700 8.300l-7.400 7.400"/>',mistake:ask(12),blunder:ask(7.600)+ask(16.200)};
document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+Object.keys(GLYPH).map(k=>`<symbol id="i-${k}" viewBox="0 0 24 24">${GLYPH[k]}</symbol>`).join('')+'</defs></svg>');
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
  g.ev=store.get('ev:'+level+':'+g.id)||[];
  return theory(g);
}
/* Ouvertures : fichier à part, appliqué dès qu'il arrive */
let BOOK={};
function theory(g){
  g.bk=[];g.opening='';g.an=null;let on=true;
  for(let i=1;i<g.fens.length&&(on||i<40);i++){const b=BOOK[key(g.fens[i])];on=on&&b!==undefined;g.bk[i]=on;if(b)g.opening=b}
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
  if(!ex)variant(ply);
  const g=ex.g,n=ex.ply;g.moves.length=n;g.fens.length=n+1;g.ev.length=Math.min(g.ev.length,n+1);g.bk.length=Math.min(g.bk.length,n+1);
  g.moves.push(m);g.fens.push(m.after);g.bk[n+1]=BOOK[key(m.after)]!==undefined;g.an=null;ex.ply++;sel=null;render();pump();
}
const done=g=>g.fens&&g.ev.filter(Boolean).length===g.fens.length;
/* Résultat d'une position finale, sinon null */
function terminal(g,i){const c=new Chess(g.fens[i]);if(c.isCheckmate())return[{mate:0,pv:[]}];if(c.isStalemate()||c.isInsufficientMaterial())return[{cp:0,pv:[]}];return null}
/* Évaluation à la demande (exercices), prioritaire sur l'analyse des parties */
const jobs=[];let running=null,aborted=false;
const evalPos=fen=>new Promise(cb=>{jobs.push({id:'job',tmp:true,cb,fens:[fen],moves:[],ev:[]});if(waiter&&running&&!running.cb&&!aborted){aborted=true;worker.postMessage('stop')}pump()});
async function pump(){
  if(busy)return;busy=true;
  try{for(;;){
    /* pendant une séance, le téléphone est réservé aux exercices */
    const auto=mode==='train'?T?[]:[cur,...games.slice(0,30)]:[ex?.g,cur,...games.slice(0,10)],g=[jobs[0],...auto].find(x=>x&&!x.bad&&!(x.fens&&done(x)));
    if(!g)break;
    try{parse(g)}catch{g.bad=true;continue}
    if(done(g)){renderList();drawTips();drawTrain();await new Promise(r=>setTimeout(r));continue}
    let i=0;while(g.ev[i])i++;
    const lv=level,f=g.fens[i],fin=terminal(g,i);running=g;const res=fin||await search(g,i,g.cb?12:lv);running=null;
    if(aborted){aborted=false;if(!g.cb&&!fin)continue}
    if(lv!==level||g.fens[i]!==f)continue;
    g.ev[i]=res.length?res:[{cp:0,pv:[]}];g.an=null;
    if(g.cb){if(done(g)){jobs.shift();g.cb(g.ev[0])}continue}
    if(done(g)&&!g.tmp)save(g);
    if(g===cur||g===ex?.g)render();else if(done(g)){renderList();drawTips()}
    if(done(g))drawTrain();
  }}finally{busy=false}
}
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
function evalText(l,t){const s=t==='w'?1:-1;if(l.mate!==undefined)return l.mate===0?(t==='w'?'0-1':'1-0'):(l.mate*s>0?'+':'-')+'M'+Math.abs(l.mate);const v=l.cp*s/100;return(v>0?'+':'')+v.toFixed(1)}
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
function grid(fen,{flip,sel,hl=[],c='#ffd60a',arrow,bad}){
  const g=new Chess(fen),b=g.board(),to=new Set(sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[]);let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){const r=flip?7-y:y,f=flip?7-x:x,s='abcdefgh'[f]+(8-r),p=b[r][f];
    h+=`<button class="sq${(r+f)%2?' k':''}${hl.includes(s)?' hl':''}${sel===s?' sel':''}${to.has(s)?' to':''}" style="--c:${c}" data-s="${s}" tabindex="${p||to.has(s)?0:-1}" aria-label="${s}${p?' '+NOM[p.type]+(p.color==='w'?' blanc':' noir'):''}">${p?`<img alt="" src="${PIECES[p.color+p.type.toUpperCase()]}">`:''}${x===0?`<small class="r">${8-r}</small>`:''}${y===7?`<small class="f">${'abcdefgh'[f]}</small>`:''}</button>`}
  return[h,arrow?arrowSvg(arrow,flip,bad):''];
}
/* Remplace seulement les cases modifiées : pas de clignotement ni d'images à redécoder */
function patch(B,h,extra){
  const C=h.split(/(?<=<\/button>)/),O=B.cells;
  if(!O||B.children.length<64)B.innerHTML=h+extra;
  else{C.forEach((x,i)=>{if(x!==O[i])B.children[i].outerHTML=x});if(extra!==B.extra){B.querySelector(':scope>svg')?.remove();B.insertAdjacentHTML('beforeend',extra)}}
  B.cells=C;B.extra=extra;
}
function arrowSvg(u,flip,bad){
  const q=s=>{const X=s.charCodeAt(0)-97,Y=8-s[1];return flip?[7.5-X,7.5-Y]:[X+.5,Y+.5]},[a,b]=q(u.slice(0,2)),[d,e]=q(u.slice(2,4)),L=Math.hypot(d-a,e-b),ux=(d-a)/L,uy=(e-b)/L,x=d-ux*.35,y=e-uy*.35;
  return`<svg viewBox="0 0 8 8"><g fill="${bad?'#e23b36':'#34a853'}" stroke="${bad?'#e23b36':'#34a853'}" stroke-linecap="round" opacity=".9"><line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke-width=".16"/><path stroke="none" d="M${d} ${e}L${x-uy*.25} ${y+ux*.25}L${x+uy*.25} ${y-ux*.25}Z"/></g></svg>`;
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
  const [g,ply]=view(),fen=retry?retry.fen:g.fens[ply],c=new Chess(fen),to=new Set((retry?.sel||sel)?c.moves({square:retry?.sel||sel,verbose:true}).map(m=>m.to):[]),b=c.board(),an=analyse(g),m=!retry&&ply?g.moves[ply-1]:null,cl=m&&an[ply-1]?.c;
  let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const r=flip?7-y:y,f=flip?7-x:x,s='abcdefgh'[f]+(8-r),p=b[r][f],hl=m&&(m.from===s||m.to===s);
    h+=`<button class="sq${(r+f)%2?' k':''}${hl?' hl':''}${(retry?retry.sel:sel)===s?' sel':''}${to.has(s)?' to':''}" data-s="${s}" tabindex="${p||to.has(s)?0:-1}" aria-label="${s}${p?' '+NOM[p.type]+(p.color==='w'?' blanc':' noir'):''}"${hl&&cl?` style="--c:${CL[cl][2]}"`:''}>`+
      (p?`<img alt="" src="${PIECES[p.color+p.type.toUpperCase()]}">`:'')+(m&&m.to===s&&cl?badge(cl):'')+(y===7||x===0?(x===0?`<small class="r">${8-r}</small>`:'')+(y===7?`<small class="f">${'abcdefgh'[f]}</small>`:''):'')+'</button>';
  }
  /* flèche verte : ce qu'il fallait jouer à la place du coup affiché */
  let ar='';const e=ply&&!retry?g.ev[ply-1]:null;
  if(e?.[0].pv[0]&&m&&cl&&e[0].pv[0]!==toUci(m)&&cl!=='book'&&an[ply-1].loss>.005){
    ar=arrowSvg(e[0].pv[0],flip);
  }
  if(h+ar!==shown.html){patch($('board'),h,ar);slide(g,ply)}
  shown={html:h+ar,g,ply,flip};
  const E=g.ev[ply]?.[0],p=E?g.V[ply]*100:50,i=$('bar').querySelector('i'),t=$('bar').querySelector('b');
  i.style.width=p+'%';t.textContent=E&&!retry?evalAt(g,ply):'';t.style.cssText=p>=50?'left:0;color:#1d1d1f':'right:0;color:#fff';
  const pl=(id,k)=>{const g=cur,q=g[k==='w'?'white':'black'];$(id).innerHTML=`<i class="${k==='w'?'':'n'}" role="img" aria-label="${k==='w'?'Blancs':'Noirs'}"></i><span>${esc(q.username)}${q.rating?'<small>'+esc(q.rating)+'</small>':''}</span><b>${done(g)?accuracy(g,k)+' %':''}</b>`};
  pl('top',flip?'w':'b');pl('bot',flip?'b':'w');
}
function drawCoach(){
  const [g,ply]=view(),an=analyse(g);let h=ex?'<p class="pv">Variante d’essai : la vraie partie n’est pas modifiée.</p>':'';
  if(retry)h=`<h2>À toi de jouer</h2><p>${esc(retry.msg)}</p><button id="sol">Voir la solution</button>`;
  else if(ex&&!ply)h+=`<h2>Et si…</h2><p>${g.moves.length?'Appuie sur la flèche de droite pour dérouler la suite, ou joue un autre coup.':'Touche une pièce, puis sa case d’arrivée. Tu joues les deux camps.'}</p>`;
  else if(!ply){
    const next=an.findIndex((m,i)=>BAD.includes(m.c)&&g.moves[i].color===mine(g));
    h=`<h2>${esc(g.opening||'Position de départ')}</h2><p>${done(g)?'Analyse terminée. Avance coup par coup, ou va droit à tes erreurs.':'Analyse en cours, tu peux déjà parcourir la partie.'}</p>`+(next>=0?'<button class="go" id="err">Ma première erreur</button>':'');
  }else{
    const m=g.moves[ply-1],a=an[ply-1],A=g.ev[ply-1],B=g.ev[ply];
    if(!a)h+=`<h2>${esc(fr(m.san))}</h2><p>Ce coup est encore en cours d'analyse.</p>`;
    else{
      const best=sanLine(g.fens[ply-1],A[0].pv),rep=sanLine(g.fens[ply],B[0].pv),isBest=A[0].pv[0]===toUci(m);
      h+=`<h2>${badge(a.c)}<span>${esc(fr(m.san))} · ${CL[a.c][0].toLowerCase()}</span></h2>`;
      if(a.c==='book')h+=`<p>Coup connu de la théorie${g.opening?' ('+esc(g.opening)+')':''}.</p>`;
      else{
        const pct=x=>Math.round(x*100);
        if(!isBest&&a.loss>.005)h+=`<p>Chances de gain : ${pct(a.before)} % → ${pct(a.after)} %.</p>`;
        if(BAD.includes(a.c)&&B[0].pv[0]){
          const M=B[0].mate,t=g.fens[ply],r=new Chess(t).get(B[0].pv[0].slice(2,4));
          if(M>0)h+=`<p>Ce coup permet un mat en ${M}, qui commence par ${esc(rep[0])}.</p>`;
          else h+=`<p>La réponse la plus forte est ${esc(rep[0])}${r?`, qui prend ${r.type==='q'||r.type==='r'?'la':'le'} ${NOM[r.type]}`:''}.</p>`;
        }
        if(a.c==='brilliant')h+=`<p>${a.sac==='joue'?(m.color===mine(g)?'Tu offres':'Ton adversaire offre')+' cette pièce':(m.color===mine(g)?'Tu laisses':'Ton adversaire laisse')+' une pièce en prise'}, et le moteur confirme que ce sacrifice est bon.</p>`;
        if(a.c==='great')h+='<p>Le seul coup vraiment bon ici : le suivant était nettement moins bon.</p>';
        if(!isBest&&a.loss>.005&&best.length)h+=`<p>Le meilleur coup était <b>${esc(best[0])}</b>${A[0].mate>0?`, avec mat en ${A[0].mate}`:''}.</p><p class="pv">Suite : ${esc(best.join(' '))}</p>`;
        if(!ex&&BAD.includes(a.c)&&m.color===mine(g))h+='<button class="go" id="redo">Rejouer ce coup</button> ';
        if(!ex&&BAD.includes(a.c)&&B[0].pv[0])h+='<button id="pun">Voir la punition</button> ';
        if(!ex&&!isBest&&a.loss>.005&&A[0].pv[0])h+='<button id="bst">Voir le meilleur</button> ';
      }
      const nx=ex?-1:an.findIndex((x,i)=>i>=ply&&BAD.includes(x.c)&&g.moves[i].color===mine(g));
      if(nx>=0)h+=`<button id="err" data-i="${nx+1}">Erreur suivante</button>`;
    }
  }
  if(ex){const E=g.ev[ply]?.[0];if(E?.pv[0])h+=`<p>Le moteur jouerait maintenant <b>${esc(sanLine(g.fens[ply],E.pv,1)[0])}</b>.</p><button id="rep">Jouer ce coup</button> `;h+='<button class="go" id="back">Revenir à la partie</button>'}
  else if(!retry)h+='<p class="pv tip">Pour tester une idée, joue-la directement sur l’échiquier.</p>';
  const bt=h.match(/<button.*?<\/button>/g);if(bt)h=h.replace(/<button.*?<\/button>/g,'')+`<div class="acts">${bt.join('')}</div>`;
  $('coach').innerHTML=h;
}
function drawSum(){
  const g=cur,an=analyse(g),n=g.ev.filter(Boolean).length,ok=done(g);
  const ring=(v,k)=>{const x=ok?parseFloat(v.replace(',','.'))||0:0,L=289;return`<div class="ring" style="--rc:${x>=80?'#34c759':x>=60?'#ff9f0a':'#ff453a'}"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="46"/>${x?`<circle cx="55" cy="55" r="46" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-x/100)}"/>`:''}</svg><b>${v}</b></div>`};
  $('acc').innerHTML=['w','b'].map(k=>{const e=ok&&elo(g,k);return`<div>${ring(ok?accuracy(g,k):'…',k)}<span class="n">${esc(g[k==='w'?'white':'black'].username)}</span><span>Précision</span>${e?`<strong>≈ ${e}</strong><span>Elo estimé</span>`:ok?'<span>Trop court pour un Elo</span>':''}</div>`}).join('');
  $('prog').hidden=ok;$('prog').firstElementChild.style.width=100*n/g.fens.length+'%';
  const N=Math.max(1,g.fens.length-1),X=i=>i/N*100,pts=[];g.fens.forEach((f,i)=>{if(g.ev[i])pts.push([X(i),100-100*g.V[i]])});
  $('graph').setAttribute('viewBox','0 0 100 100');$('graph').setAttribute('preserveAspectRatio','none');
  $('graph').innerHTML=(pts.length?`<path fill="#f5f5f7" d="M0 100L${pts.map(p=>p.join(' ')).join('L')}L${pts.at(-1)[0]} 100Z"/>`:'')+`<path d="M0 50H100M${X(ply)} 0V100" stroke="#0a84ff" stroke-width="1.5" fill="none" vector-effect="non-scaling-stroke"/>`+
    an.map((m,i)=>['mistake','blunder','miss','brilliant','great'].includes(m.c)?`<path d="M${pts[i+1][0]} ${pts[i+1][1]}h.001" stroke="${CL[m.c][2]}" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`:'').join('');
  $('counts').innerHTML=Object.keys(CL).map(c=>{const q=k=>an.filter((m,i)=>m.c===c&&g.moves[i].color===k).length,w=q('w'),b=q('b');const n=x=>`<td${x?'':' class="z"'}>${x}</td>`;return`<tr>${n(w)}<td>${badge(c)}${CL[c][0]}</td>${n(b)}</tr>`}).join('');
  if($('mv').hidden)return;
  let h='',num=+g.fens[0].split(' ')[5];
  g.moves.forEach((m,i)=>{if(m.color==='w'||!i)h+=`<span>${num}.</span>`;if(!i&&m.color==='b')h+='<span>…</span>';
    h+=`<button data-p="${i+1}" class="${ply===i+1?'on':''}">${an[i]?badge(an[i].c):''}${esc(fr(m.san))}</button>`;if(m.color==='b')num++});
  const top=$('moves').scrollTop;$('moves').innerHTML=h;$('moves').scrollTop=top;
  const o=$('moves').querySelector('.on');if(o&&o.offsetParent){const box=$('moves'),y=o.offsetTop;if(y<box.scrollTop||y>box.scrollTop+box.clientHeight-40)box.scrollTop=y-100}
}
function renderList(){
  $('games').hidden=!games.length;$('list').innerHTML=games.map((g,i)=>{const me=mine(g)==='w'?'white':'black',op=me==='white'?'black':'white',r=g[me].result,res=!r?'':r==='win'?'Victoire':g[op].result==='win'?'Défaite':'Nulle';
    const d=g.end?new Date(g.end*1000).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'';
    return`<button data-g="${i}" class="${g===cur?'on':''}"><b>${esc(g[op].username)}</b><small>${res?`<span class="res ${res==='Victoire'?'win':res==='Défaite'?'los':''}">${res}</span>`:''}${g[op].rating?(res?' · ':'')+esc(g[op].rating):''}</small><small>${esc([g.tc,d,g.bad?'illisible':isSaved(g)?'':'en attente'].filter(Boolean).join(' · '))}</small></button>`}).join('');
}
const isSaved=g=>g.fens?done(g):(store.get('idx')||[]).includes('ev:'+level+':'+g.id);
function render(){if(!cur)return;drawBoard();drawCoach();drawSum();drawTips();renderList()}
function open(g){try{parse(g)}catch{g.bad=true;say('Cette partie est illisible.',true);renderList();return}
  cur=g;ply=0;retry=ex=sel=null;stop();flip=mine(g)==='b';render();pump()}
function go(n){if(!cur)return;retry=ex=sel=null;ply=Math.max(0,Math.min(cur.moves.length,n));render()}
const playing=()=>document.querySelector('[data-n=play]').classList.toggle('on',!!timer);
function stop(){clearInterval(timer);timer=null;playing()}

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
    else say(`${who} · à jour à ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}`);
    if(fresh.length&&((first&&!ply)||!retry&&!ex&&document.activeElement!==$('q')))open(games[0]);else renderList();
    pump();
  }catch(e){say(e.status===404?"Chess.com ne connaît pas ce pseudo.":e.status===429?'Chess.com demande de ralentir. Nouvel essai dans une minute.':'Chess.com ne répond pas (connexion coupée, ou accès refusé par sa protection anti-robots). Nouvel essai dans une minute.',true)}
  finally{loading=false;if(who!==user)load(true)}
}

/* ---------- commandes ---------- */
$('f').onsubmit=e=>{e.preventDefault();const u=$('user').value.trim().replace(/^.*\/member\//,'').replace(/^@/,'');if(!u)return;user=u;$('user').value=u;$('user').blur();$('set').close();store.set('user',u);games=[];recall();load(true)};
$('refresh').onclick=()=>{$('set').close();load(!games.length)};
$('pgn').oninput=()=>$('pgn').setCustomValidity('');
$('gear').onclick=()=>$('set').showModal();$('close').onclick=()=>$('set').close();$('set').onclick=e=>{if(e.target===$('set'))$('set').close()};
const tab=id=>{for(const t of $('tabs').children){const on=t.id===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;$(t.getAttribute('aria-controls')).hidden=!on}if(cur){drawSum();drawTips()}};
$('tabs').onclick=e=>{const t=e.target.closest('[role=tab]');if(t)tab(t.id)};
$('tabs').onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;e.stopPropagation();const L=[...$('tabs').children],t=L[(L.indexOf(document.activeElement)+d+4)%4];tab(t.id);t.focus()};
$('lvl').onchange=e=>{T=null;level=+e.target.value;ex=sel=null;store.set('lvl',level);for(const g of games.concat(cur||[]))if(g.fens){g.ev=store.get('ev:'+level+':'+g.id)||[];g.an=null}render();pump()};
$('paste').onclick=()=>{const p=$('pgn').value.trim();if(!p)return;let h=0;for(const c of p)h=(h*31+c.charCodeAt(0))|0;const g={id:'pgn'+h,pgn:p,tc:'PGN'};try{parse(g);if(!g.moves.length)throw 0}catch{$('pgn').setCustomValidity('Ce PGN est illisible.');$('pgn').reportValidity();return}games=[g,...games.filter(x=>x.id!==g.id)];$('set').close();open(g)};
$('list').onclick=e=>{const b=e.target.closest('[data-g]');if(b){open(games[b.dataset.g]);scrollTo({top:0,behavior:'smooth'})}};
$('moves').onclick=e=>{const b=e.target.closest('[data-p]');if(b)go(+b.dataset.p)};
$('graph').onclick=e=>{const r=$('graph').getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(cur.fens.length-1)))};
const step=n=>{if(!ex)return go(n);ex.ply=Math.max(0,Math.min(ex.g.moves.length,n));sel=null;render()};
const nav={first:()=>step(0),prev:()=>step(view()[1]-1),next:()=>step(view()[1]+1),last:()=>step(1e9),flip:()=>{flip=!flip;render()},play:()=>{if(timer)return stop();timer=setInterval(()=>{const [g,p]=view();if(p>=g.moves.length)return stop();step(p+1)},1000);playing()}};
document.querySelector('nav').onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(!n||!cur)return;if(n!=='play')stop();nav[n]()};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!cur||mode==='train'||$('set').open)return;const n={ArrowLeft:'prev',ArrowRight:'next',Home:'first',End:'last'}[e.key];if(n){e.preventDefault();stop();nav[n]()}});
$('coach').onclick=e=>{const id=e.target.id;
  if(id==='err'){const i=e.target.dataset.i;go(i?+i:analyse(cur).findIndex((m,i)=>BAD.includes(m.c)&&cur.moves[i].color===mine(cur))+1)}
  if(id==='redo'){stop();retry={ply,fen:cur.fens[ply-1],msg:'Trouve mieux : touche une pièce, puis sa case d’arrivée.'};render()}
  if(id==='sol')go(retry.ply);
  if(id==='back')go(ply);
  if(id==='pun'||id==='bst'){stop();const f=id==='pun'?ply:ply-1;variant(f,cur.ev[f][0].pv);ex.ply=1;render();pump()}
  if(id==='rep'){const [g,p]=view(),u=g.ev[p][0].pv[0],c=new Chess(g.fens[p]);tryMove(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}))}};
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
  const c=new Chess(retry.fen),p=c.get(s);if(p&&p.color===c.turn()){retry.sel=s;return render()}
  if(!retry.sel)return;let m;try{m=c.move({from:retry.sel,to:s,promotion:'q'})}catch{retry.sel=null;return render()}
  const E=cur.ev[retry.ply-1],t=m.color,u=toUci(m),top=win(E[0],t),good=E.find(l=>l.pv[0]===u&&Math.abs(top-win(l,t))<=.02);
  retry.sel=null;
  if(good){retry.fen=c.fen();retry.ok=true;retry.msg=`Bien vu, ${fr(m.san)} est ${E[0].pv[0]===u?'le meilleur coup':'aussi bon que le meilleur coup'}.`}
  else retry.msg=`${fr(m.san)} n’est pas le coup du moteur. Essaie encore.`;
  render()};

/*EXPLAIN*/
/*TRAIN*/
/* ---------- démarrage ---------- */
level=store.get('lvl')||14;$('lvl').value=level;user=store.get('user')||'';$('user').value=user;
const demo={id:'demo',tc:'Exemple',pgn:'[White "Paul Morphy"]\n[Black "Duc de Brunswick"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0'};
if(user){recall();load(true)}else{open(demo);say('Exemple : entre ton pseudo pour voir tes parties');$('set').showModal()}
setInterval(()=>{if(!document.hidden)load(false)},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(false)});
if('serviceWorker'in navigator&&location.protocol!=='file:')addEventListener('load',()=>setTimeout(()=>navigator.serviceWorker.register('sw.js').catch(()=>{}),1500));
}
