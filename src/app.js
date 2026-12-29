{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const CL={brilliant:['Brillant','!!','#1fa8a0'],great:['Très bon coup','!','#4d86d8'],best:['Meilleur coup','★','#5f9e3c'],excellent:['Excellent','✓','#6fa84a'],good:['Bon','•','#7c9a6a'],book:['Théorie','≡','#a07b55'],forced:['Forcé','→','#8a7b94'],inaccuracy:['Imprécision','?!','#d99a1c'],miss:['Occasion manquée','✕','#e0607a'],mistake:['Erreur','?','#e5762a'],blunder:['Gaffe','??','#d93636']};
const BAD=['inaccuracy','miss','mistake','blunder'],VAL={p:1,n:3,b:3,r:5,q:9,k:99};
const NOM={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
const badge=c=>`<em style="--c:${CL[c][2]}">${CL[c][1]}</em>`;
const fr=s=>s.replace(/[KQRBN]/g,c=>({K:'R',Q:'D',R:'T',B:'F',N:'C'})[c]);
const key=f=>f.split(' ').slice(0,4).join(' ');
const toUci=m=>m.from+m.to+(m.promotion||'');

/* ---------- moteur ---------- */
let worker,waiter,lines={};
function boot(){
  /* Le binaire voyage dans le worker : ainsi la page marche aussi ouverte par double-clic (file://) */
  const pre='{const s=atob("'+$('sfwasm').textContent.trim()+'"),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);self.fetch=async()=>new Response(u,{headers:{"content-type":"application/wasm"}})}\n';
  const j=URL.createObjectURL(new Blob([pre,$('sfjs').textContent],{type:'text/javascript'}));$('sfwasm').remove();
  worker=new Worker(j+'#sf.wasm');
  worker.onerror=e=>say("Le moteur d'analyse n'a pas démarré : "+(e.message||'navigateur trop ancien'),true);
  worker.onmessage=({data})=>{
    if(typeof data!=='string')return;
    if(data.startsWith('info')&&data.includes(' pv ')&&!/(upper|lower)bound/.test(data)){
      const m=data.match(/ score (cp|mate) (-?\d+)/),n=+(data.match(/ multipv (\d+)/)?.[1]||1);
      if(m)lines[n]={[m[1]]:+m[2],pv:data.split(' pv ')[1].trim().split(' ').slice(0,8)};
    }else if(data.startsWith('bestmove')&&waiter){const r=waiter;waiter=null;r([lines[1],lines[2]].filter(Boolean))}
  };
  worker.postMessage('uci');worker.postMessage('setoption name MultiPV value 2');worker.postMessage('setoption name Hash value 32');
}
const search=(g,i,depth)=>new Promise(r=>{lines={};waiter=r;
  worker.postMessage(`position fen ${g.fens[0]}${i?' moves '+g.moves.slice(0,i).map(toUci).join(' '):''}`);
  worker.postMessage(`go depth ${depth} movetime ${depth*250}`)});

/* ---------- parties ---------- */
let games=[],cur=null,ply=0,flip=false,retry=null,timer=null,user='',level=14,busy=false;
function parse(g){
  if(g.fens)return g;
  const c=new Chess();c.loadPgn(g.pgn);
  g.moves=c.history({verbose:true});g.fens=g.moves.length?[g.moves[0].before,...g.moves.map(m=>m.after)]:[c.fen()];
  const h=c.getHeaders();g.white??={username:h.White||'Blancs',rating:h.WhiteElo};g.black??={username:h.Black||'Noirs',rating:h.BlackElo};
  g.result=h.Result||'*';
  g.ev=store.get('ev:'+level+':'+g.id)||[];
  g.bk=[];g.opening='';let on=true;
  for(let i=1;i<g.fens.length;i++){const b=BOOK[key(g.fens[i])];on=on&&b!==undefined;g.bk[i]=on;if(b)g.opening=b}
  return g;
}
const done=g=>g.fens&&g.ev.filter(Boolean).length===g.fens.length;
/* Résultat d'une position finale, sinon null */
function terminal(g,i){const c=new Chess(g.fens[i]);if(c.isCheckmate())return[{mate:0,pv:[]}];if(c.isStalemate()||c.isInsufficientMaterial())return[{cp:0,pv:[]}];return null}
async function pump(){
  if(busy)return;busy=true;
  try{for(;;){
    const auto=games.slice(0,10),g=[cur,...auto].find(x=>x&&!x.bad&&!(x.fens&&done(x)));
    if(!g)break;
    try{parse(g)}catch{g.bad=true;continue}
    if(done(g))continue;
    let i=0;while(g.ev[i])i++;
    const lv=level,res=terminal(g,i)||await search(g,i,lv);
    if(lv!==level)continue;
    g.ev[i]=res.length?res:[{cp:0,pv:[]}];g.an=null;
    if(done(g))save(g);
    if(g===cur)render();else if(done(g))renderList();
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
function sacrifice(m,after){
  if('pk'.includes(m.piece)||m.promotion)return false;
  const gain=VAL[m.captured]||0;if(VAL[m.piece]-gain<2)return false;
  const c=new Chess(after),caps=c.moves({verbose:true}).filter(x=>x.to===m.to&&x.captured);if(!caps.length)return false;
  return caps.some(x=>{if(VAL[x.piece]<VAL[m.piece]&&VAL[m.piece]-gain-VAL[x.piece]>=2)return true;
    const d=new Chess(x.after);return!d.moves({verbose:true}).some(y=>y.to===m.to&&y.captured)});
}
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
    const prev=mv[i-1],recap=i&&g.moves[i-1].captured&&g.moves[i-1].to===m.to;let c;
    if(g.bk[i+1])c='book';
    else if(!A[1]&&isBest)c='forced';
    else if(loss<=.02&&after>=.5&&(second===null||second<.95)&&sacrifice(m,g.fens[i+1]))c='brilliant';
    else if(isBest)c=second!==null&&before-second>=.15&&!recap?'great':'best';
    else if(loss<=.02)c='excellent';else if(loss<=.05)c='good';
    else if(loss>.1&&prev&&prev.loss>.1&&after>=.4)c='miss';
    else c=loss<=.1?'inaccuracy':loss<=.2?'mistake':'blunder';
    mv.push({c,loss,before,after});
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
function sanLine(fen,pv,n=5){const c=new Chess(fen),o=[];for(const u of pv.slice(0,n)){try{o.push(fr(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san))}catch{break}}return o}

/* ---------- affichage ---------- */
function say(t,err){$('status').textContent=t;$('status').className=err?'err':''}
const mine=g=>g.black.username.toLowerCase()===user.toLowerCase()?'b':'w';
function drawBoard(){
  const g=cur,fen=retry?retry.fen:g.fens[ply],c=new Chess(fen),b=c.board(),an=analyse(g),m=!retry&&ply?g.moves[ply-1]:null,cl=m&&an[ply-1]?.c;
  let h='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const r=flip?7-y:y,f=flip?7-x:x,s='abcdefgh'[f]+(8-r),p=b[r][f],hl=m&&(m.from===s||m.to===s);
    h+=`<button class="sq${(r+f)%2?' k':''}${hl?' hl':''}${retry?.sel===s?' sel':''}" data-s="${s}" tabindex="${retry?0:-1}" aria-label="${s}${p?' '+NOM[p.type]+(p.color==='w'?' blanc':' noir'):''}"${hl&&cl?` style="--c:${CL[cl][2]}99"`:''}>`+
      (p?`<img alt="" src="${PIECES[p.color+p.type.toUpperCase()]}">`:'')+(m&&m.to===s&&cl?badge(cl):'')+(y===7||x===0?`<small>${x===0?8-r:''}${y===7?'abcdefgh'[f]:''}</small>`:'')+'</button>';
  }
  /* flèche verte : ce qu'il fallait jouer à la place du coup affiché */
  let ar='';const e=ply&&!retry?g.ev[ply-1]:null;
  if(e?.[0].pv[0]&&m&&cl&&e[0].pv[0]!==toUci(m)&&cl!=='book'&&an[ply-1].loss>.005){
    const q=s=>{const X=s.charCodeAt(0)-97,Y=8-s[1];return flip?[7.5-X,7.5-Y]:[X+.5,Y+.5]},[a,b1]=q(e[0].pv[0].slice(0,2)),[d,b2]=q(e[0].pv[0].slice(2,4)),L=Math.hypot(d-a,b2-b1),ux=(d-a)/L,uy=(b2-b1)/L,ex=d-ux*.35,ey=b2-uy*.35;
    ar=`<svg viewBox="0 0 8 8"><g fill="#3f9b3a" stroke="#3f9b3a" opacity=".85"><line x1="${a}" y1="${b1}" x2="${ex}" y2="${ey}" stroke-width=".16"/><path stroke="none" d="M${d} ${b2}L${ex-uy*.25} ${ey+ux*.25}L${ex+uy*.25} ${ey-ux*.25}Z"/></g></svg>`;
  }
  $('board').innerHTML=h+ar;
  const E=g.ev[ply]?.[0],p=E?g.V[ply]*100:50,i=$('bar').querySelector('i'),t=$('bar').querySelector('b');
  i.style.height=p+'%';i.style.top=flip?0:'auto';i.style.bottom=flip?'auto':0;t.textContent=E&&!retry?evalAt(g,ply):'';t.style.top=p>=50===flip?'2px':'auto';t.style.bottom=p>=50===flip?'auto':'2px';
  const pl=(id,k)=>{const q=g[k==='w'?'white':'black'];$(id).innerHTML=`<span>${k==='w'?'♔':'♚'} ${esc(q.username)}${q.rating?' ('+esc(q.rating)+')':''}</span><b>${done(g)?accuracy(g,k)+' %':''}</b>`};
  pl('top',flip?'w':'b');pl('bot',flip?'b':'w');
}
function drawCoach(){
  const g=cur,an=analyse(g);let h='';
  if(retry)h=`<h2>À toi de jouer</h2><p>${esc(retry.msg)}</p><button id="sol">Voir la solution</button>`;
  else if(!ply){
    const next=an.findIndex((m,i)=>BAD.includes(m.c)&&g.moves[i].color===mine(g));
    h=`<h2>${esc(g.opening||'Position de départ')}</h2><p>${done(g)?'Analyse terminée. Avance coup par coup, ou va droit à tes erreurs.':'Analyse en cours, tu peux déjà parcourir la partie.'}</p>`+(next>=0?'<button class="go" id="err">Ma première erreur</button>':'');
  }else{
    const m=g.moves[ply-1],a=an[ply-1],A=g.ev[ply-1],B=g.ev[ply];
    if(!a)h=`<h2>${esc(fr(m.san))}</h2><p>Ce coup est encore en cours d'analyse.</p>`;
    else{
      const best=sanLine(g.fens[ply-1],A[0].pv),rep=sanLine(g.fens[ply],B[0].pv),isBest=A[0].pv[0]===toUci(m);
      h=`<h2>${badge(a.c)}<span>${esc(fr(m.san))} : ${CL[a.c][0].toLowerCase()}</span></h2>`;
      if(a.c==='book')h+=`<p>Coup connu de la théorie${g.opening?' ('+esc(g.opening)+')':''}.</p>`;
      else{
        const pct=x=>Math.round(x*100);
        if(!isBest&&a.loss>.005)h+=`<p>Chances de gain : ${pct(a.before)} % → ${pct(a.after)} %.</p>`;
        if(BAD.includes(a.c)&&B[0].pv[0]){
          const M=B[0].mate,t=g.fens[ply],r=new Chess(t).get(B[0].pv[0].slice(2,4));
          if(M>0)h+=`<p>Ce coup permet un mat en ${M}, qui commence par ${esc(rep[0])}.</p>`;
          else h+=`<p>La réponse la plus forte est ${esc(rep[0])}${r?`, qui prend ${r.type==='q'||r.type==='r'?'la':'le'} ${NOM[r.type]}`:''}.</p>`;
        }
        if(a.c==='brilliant')h+='<p>Un sacrifice qui tient la route.</p>';
        if(a.c==='great')h+='<p>Le seul coup vraiment bon ici : le suivant était nettement moins bon.</p>';
        if(!isBest&&a.loss>.005&&best.length)h+=`<p>Le meilleur coup était <b>${esc(best[0])}</b>${A[0].mate>0?`, avec mat en ${A[0].mate}`:''}.</p><p class="pv">Suite : ${esc(best.join(' '))}</p>`;
        if(BAD.includes(a.c)&&m.color===mine(g))h+='<button class="go" id="redo">Rejouer ce coup</button> ';
      }
      const nx=an.findIndex((x,i)=>i>=ply&&BAD.includes(x.c)&&g.moves[i].color===mine(g));
      if(nx>=0)h+=`<button id="err" data-i="${nx+1}">Erreur suivante</button>`;
    }
  }
  $('coach').innerHTML=h;
}
function drawSum(){
  const g=cur,an=analyse(g),n=g.ev.filter(Boolean).length,ok=done(g);
  $('acc').innerHTML=['w','b'].map(k=>`<div><b>${ok?accuracy(g,k):'…'}</b><span>Précision de ${esc(g[k==='w'?'white':'black'].username)}</span></div>`).join('');
  $('prog').hidden=ok;$('prog').firstElementChild.style.width=100*n/g.fens.length+'%';
  const N=Math.max(1,g.fens.length-1),X=i=>i/N*100,pts=[];g.fens.forEach((f,i)=>{if(g.ev[i])pts.push([X(i),100-100*g.V[i]])});
  $('graph').setAttribute('viewBox','0 0 100 100');$('graph').setAttribute('preserveAspectRatio','none');
  $('graph').innerHTML=(pts.length?`<path fill="#f4ecf6" d="M0 100L${pts.map(p=>p.join(' ')).join('L')}L${pts.at(-1)[0]} 100Z"/>`:'')+`<path d="M0 50H100M${X(ply)} 0V100" stroke="#ff7a5c" stroke-width="1.5" fill="none" vector-effect="non-scaling-stroke"/>`+
    an.map((m,i)=>['mistake','blunder','miss','brilliant','great'].includes(m.c)?`<path d="M${pts[i+1][0]} ${pts[i+1][1]}h.001" stroke="${CL[m.c][2]}" stroke-width="9" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`:'').join('');
  $('counts').innerHTML=Object.keys(CL).map(c=>{const q=k=>an.filter((m,i)=>m.c===c&&g.moves[i].color===k).length,w=q('w'),b=q('b');return w+b?`<tr><td>${w}</td><td>${badge(c)}${CL[c][0]}</td><td>${b}</td></tr>`:''}).join('');
  let h='',num=+g.fens[0].split(' ')[5];
  g.moves.forEach((m,i)=>{if(m.color==='w'||!i)h+=`<span>${num}.</span>`;if(!i&&m.color==='b')h+='<span>…</span>';
    h+=`<button data-p="${i+1}" class="${ply===i+1?'on':''}">${an[i]?badge(an[i].c):''}${esc(fr(m.san))}</button>`;if(m.color==='b')num++});
  const top=$('moves').scrollTop;$('moves').innerHTML=h;$('moves').scrollTop=top;
  const o=$('moves').querySelector('.on');if(o){const box=$('moves'),y=o.offsetTop-box.offsetTop;if(y<box.scrollTop||y>box.scrollTop+box.clientHeight-40)box.scrollTop=y-100}
}
function renderList(){
  $('list').innerHTML=games.map((g,i)=>{const me=mine(g)==='w'?'white':'black',op=me==='white'?'black':'white',r=g[me].result,res=!r?'':r==='win'?'Victoire':g[op].result==='win'?'Défaite':'Nulle';
    const d=g.end?new Date(g.end*1000).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'';
    return`<button data-g="${i}" class="${g===cur?'on':''}"><b>${esc(g[op].username)}${g[op].rating?' ('+esc(g[op].rating)+')':''}</b><small>${esc([res,g.tc,d,g.bad?'illisible':isSaved(g)?'analysée':''].filter(Boolean).join(' · '))}</small></button>`}).join('')||'<small>Aucune partie chargée.</small>';
}
const isSaved=g=>g.fens?done(g):(store.get('idx')||[]).includes('ev:'+level+':'+g.id);
function render(){if(!cur)return;drawBoard();drawCoach();drawSum();renderList()}
function open(g){try{parse(g)}catch{g.bad=true;say('Cette partie est illisible.',true);renderList();return}
  cur=g;ply=0;retry=null;stop();flip=mine(g)==='b';render();pump()}
function go(n){if(!cur)return;retry=null;ply=Math.max(0,Math.min(cur.moves.length,n));render()}
function stop(){clearInterval(timer);timer=null}

/* ---------- Chess.com ---------- */
const TC={bullet:'Bullet',blitz:'Blitz',rapid:'Rapide',daily:'Différé'};let loading=false;
async function api(u){const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Object.assign(new Error(r.status),{status:r.status});return r.json()}
async function load(first){
  if(!user||loading)return;loading=true;const who=user;
  if(first)say('Récupération de tes parties…');
  try{
    const {archives}=await api(`https://api.chess.com/pub/player/${encodeURIComponent(who.toLowerCase())}/games/archives`);
    let raw=[];for(const u of archives.slice(-6).reverse()){raw=raw.concat((await api(u)).games.filter(g=>g.rules==='chess'&&g.pgn).reverse());if(raw.length>=30||!first&&raw.length)break}
    if(who!==user)return;
    raw.sort((a,b)=>b.end_time-a.end_time);
    const old=new Map(games.map(g=>[g.id,g])),fresh=raw.map(g=>({id:g.uuid||g.url,pgn:g.pgn,white:g.white,black:g.black,end:g.end_time,tc:TC[g.time_class]||g.time_class})).filter(g=>!old.has(g.id));
    games=[...fresh,...games].sort((a,b)=>(b.end||0)-(a.end||0)).slice(0,30);
    if(!games.length)say('Aucune partie trouvée pour ce pseudo.');
    else say(`Connecté à ${who}. Dernière vérification à ${new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}, nouvelle vérification chaque minute.`);
    if(fresh.length&&(first||!retry))open(games[0]);else renderList();
    pump();
  }catch(e){say(e.status===404?"Chess.com ne connaît pas ce pseudo.":e.status===429?'Chess.com demande de ralentir. Nouvel essai dans une minute.':'Chess.com ne répond pas (connexion coupée, ou accès refusé par sa protection anti-robots). Nouvel essai dans une minute.',true)}
  finally{loading=false;if(who!==user)load(true)}
}

/* ---------- commandes ---------- */
$('f').onsubmit=e=>{e.preventDefault();const u=$('user').value.trim().replace(/^.*\/member\//,'').replace(/^@/,'');if(!u)return;user=u;$('user').value=u;store.set('user',u);games=[];load(true)};
$('refresh').onclick=()=>load(!games.length);
$('lvl').onchange=e=>{level=+e.target.value;store.set('lvl',level);for(const g of games.concat(cur||[]))if(g.fens){g.ev=store.get('ev:'+level+':'+g.id)||[];g.an=null}render();pump()};
$('paste').onclick=()=>{const p=$('pgn').value.trim();if(!p)return;let h=0;for(const c of p)h=(h*31+c.charCodeAt(0))|0;const g={id:'pgn'+h,pgn:p,tc:'PGN'};try{parse(g);if(!g.moves.length)throw 0}catch{say('Ce PGN est illisible.',true);return}games=[g,...games.filter(x=>x.id!==g.id)];open(g)};
$('list').onclick=e=>{const b=e.target.closest('[data-g]');if(b){open(games[b.dataset.g]);scrollTo({top:0,behavior:'smooth'})}};
$('moves').onclick=e=>{const b=e.target.closest('[data-p]');if(b)go(+b.dataset.p)};
$('graph').onclick=e=>{const r=$('graph').getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(cur.fens.length-1)))};
const nav={first:()=>go(0),prev:()=>go(ply-1),next:()=>go(ply+1),last:()=>go(1e9),flip:()=>{flip=!flip;render()},play:()=>{if(timer)return stop();timer=setInterval(()=>{if(ply>=cur.moves.length)return stop();go(ply+1)},1000)}};
document.querySelector('.nav').onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(!n||!cur)return;if(n!=='play')stop();nav[n]()};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!cur)return;const n={ArrowLeft:'prev',ArrowRight:'next',Home:'first',End:'last'}[e.key];if(n){e.preventDefault();stop();nav[n]()}});
$('coach').onclick=e=>{const id=e.target.id;
  if(id==='err'){const i=e.target.dataset.i;go(i?+i:analyse(cur).findIndex((m,i)=>BAD.includes(m.c)&&cur.moves[i].color===mine(cur))+1)}
  if(id==='redo'){stop();retry={ply,fen:cur.fens[ply-1],msg:'Trouve mieux : touche une pièce, puis sa case d’arrivée.'};render()}
  if(id==='sol')go(retry.ply)};
$('board').onclick=e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(!retry||!s||retry.ok)return;
  const c=new Chess(retry.fen),p=c.get(s);if(p&&p.color===c.turn()){retry.sel=s;return render()}
  if(!retry.sel)return;let m;try{m=c.move({from:retry.sel,to:s,promotion:'q'})}catch{retry.sel=null;return render()}
  const E=cur.ev[retry.ply-1],t=m.color,u=toUci(m),top=win(E[0],t),good=E.find(l=>l.pv[0]===u&&Math.abs(top-win(l,t))<=.02);
  retry.sel=null;
  if(good){retry.fen=c.fen();retry.ok=true;retry.msg=`Bien vu, ${fr(m.san)} est ${E[0].pv[0]===u?'le meilleur coup':'aussi bon que le meilleur coup'}.`}
  else retry.msg=`${fr(m.san)} n’est pas le coup du moteur. Essaie encore.`;
  render()};

/* ---------- démarrage ---------- */
level=store.get('lvl')||14;$('lvl').value=level;user=store.get('user')||'';$('user').value=user;
const demo={id:'demo',tc:'Exemple',pgn:'[White "Paul Morphy"]\n[Black "Duc de Brunswick"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0'};
boot();
if(user)load(true);else open(demo);
setInterval(()=>{if(!document.hidden)load(false)},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(false)});
}
