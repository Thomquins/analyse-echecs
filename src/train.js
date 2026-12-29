/* ========== Entraînement personnalisé ========== */
/* Chaque faiblesse : ce qui se passe, pourquoi, méthode, et thèmes d'exercices Lichess associés */
const WEAK={
prise:{t:'Pièces laissées en prise',n:'pièce laissée en prise',why:'Tu joues ton idée sans vérifier ce que l’adversaire peut capturer juste après. C’est la cause la plus rapide à corriger.',how:['Choisis ton coup, mais ne le joue pas encore.','Regarde toutes les captures que l’adversaire aurait ensuite, une par une.','Vérifie surtout la pièce que tu viens de bouger et celles qu’elle ne défend plus.'],pz:['hangingPiece','defensiveMove','trappedPiece']},
fourche:{t:'Fourchettes subies',n:'fourchette subie',why:'Une seule pièce adverse attaque deux des tiennes, et tu ne peux en sauver qu’une. Les cavaliers et la dame en sont les spécialistes.',how:['Repère les cases d’où un cavalier adverse toucherait deux de tes pièces.','Évite de laisser ton roi et ta dame sur des cases reliées par un saut de cavalier.','Défends tes pièces : une fourchette fait bien moins mal si elles sont protégées.'],pz:['fork','defensiveMove']},
matSubi:{t:'Mats que tu n’as pas vus venir',n:'mat non vu',why:'Ton attention est sur ton attaque et tu oublies ton propre roi.',how:['Avant chaque coup, cherche tous les échecs que l’adversaire peut te donner.','Compte les cases de fuite de ton roi. S’il n’en a aucune, crée-lui une sortie.','Quand plusieurs pièces adverses visent ton roi, défends d’abord.'],pz:['mateIn2','backRankMate','defensiveMove']},
matRate:{t:'Mats manqués',n:'mat manqué',why:'Tu avais un mat forcé et tu es passé à côté. Reconnaître les schémas les plus courants suffit à en trouver la plupart.',how:['Regarde d’abord tous tes échecs, même ceux qui sacrifient une pièce.','Pour chacun, liste les cases de fuite du roi adverse.','S’il n’en reste qu’une, cherche le coup qui la contrôle.'],pz:['mateIn1','mateIn2','backRankMate']},
manque:{t:'Cadeaux non pris',n:'cadeau non pris',why:'L’adversaire laisse une pièce en prise et tu continues ton plan sans le voir.',how:['Après chaque coup adverse, demande-toi ce qu’il ne défend plus.','Passe en revue toutes tes captures possibles, même les plus étranges.','Compte les attaquants et les défenseurs avant de prendre.'],pz:['hangingPiece','trappedPiece']},
tactique:{t:'Tactiques manquées',n:'tactique manquée',why:'Un coup double, un clouage ou une attaque à la découverte te faisait gagner du matériel.',how:['Cherche les pièces adverses non défendues ou alignées.','Demande-toi quel coup en attaque deux à la fois.','Examine dans l’ordre : échecs, captures, menaces.'],pz:['fork','pin','skewer','discoveredAttack']},
ouverture:{t:'Débuts de partie',n:'erreur d’ouverture',why:'Tu perds l’avantage avant même que la vraie partie commence, souvent par un coup trop pressé.',how:['Sors un cavalier ou un fou à chaque coup, sans rejouer deux fois la même pièce.','Occupe ou contrôle le centre, puis roque avant le dixième coup.','Ne sors pas la dame tôt : elle devient une cible.'],pz:['opening']},
finale:{t:'Finales',n:'erreur de finale',why:'Avec peu de pièces, chaque coup compte double et une position gagnée peut vite devenir nulle.',how:['Active ton roi : en finale, c’est une pièce d’attaque.','Crée un pion passé et pousse-le avec le soutien du roi.','Place tes tours derrière les pions passés.'],pz:['pawnEndgame','rookEndgame']},
calcul:{t:'Choix de coups en milieu de partie',n:'mauvais choix',why:'Aucune pièce perdue tout de suite, mais ta position se dégrade : tu joues le premier coup qui te vient.',how:['Trouve toujours deux coups possibles avant de choisir.','Pour chacun, imagine la meilleure réponse adverse.','Sans rien de forcé, améliore ta pièce la moins active.'],pz:['pin','discoveredAttack','defensiveMove']}};
const PZN={hangingPiece:'pièce non défendue',defensiveMove:'coup défensif',trappedPiece:'pièce enfermée',fork:'fourchette',mateIn1:'mat en 1',mateIn2:'mat en 2',backRankMate:'mat du couloir',pin:'clouage',skewer:'enfilade',discoveredAttack:'attaque à la découverte',opening:'piège d’ouverture',pawnEndgame:'finale de pions',rookEndgame:'finale de tours'};

/* La pièce arrivée en sq attaque-t-elle au moins deux cibles sérieuses, sans pouvoir être prise à bon compte ? */
function fork(fen,sq){
  const c=new Chess(fen),p=c.get(sq);if(!p||exchange(fen,sq)>0)return false;let n=0;
  for(const q of c.board().flat())if(q&&q.color!==p.color&&c.attackers(q.square,p.color).includes(sq)&&(q.type==='k'||VAL[q.type]>VAL[p.type]||q.type!=='p'&&!c.attackers(q.square,q.color).length))n++;
  return n>1;
}
const play=(fen,u)=>{const c=new Chess(fen),m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});return m};
/* Cause principale de chaque erreur d'un joueur */
function diagnose(g){
  if(g.dg?.lv===level)return g.dg.L;
  const me=mine(g),ck=[...(g.pgn||'').matchAll(/%clk (\d+):(\d+):([\d.]+)/g)].map(x=>x[1]*3600+x[2]*60+ +x[3]),L=[];
  analyse(g).forEach((a,i)=>{const m=g.moves[i];if(m.color!==me||!BAD.includes(a.c))return;
    const A=g.ev[i][0],B=g.ev[i+1][0],f0=g.fens[i],f1=g.fens[i+1],best=A.pv[0],rep=B.pv[0];let k;
    try{
      const got=VAL[m.captured]||0,no=+f0.split(' ')[5],few=f0.split(' ')[0].replace(/[^qrbnQRBN]/g,'').length<=6;
      if(A.mate>0&&!(B.mate<=0))k='matRate';
      else if(B.mate>0)k='matSubi';
      else if(rep&&new Chess(f1).get(rep.slice(2,4))&&exchange(f1,rep.slice(2,4))-got>=2)k='prise';
      else if(rep&&fork(play(f1,rep).after,rep.slice(2,4)))k='fourche';
      else if(best&&new Chess(f0).get(best.slice(2,4))&&exchange(f0,best.slice(2,4))>=2)k='manque';
      else if(best&&fork(play(f0,best).after,best.slice(2,4)))k='tactique';
      else k=few?'finale':no<=10?'ouverture':'calcul';
    }catch{k='calcul'}
    L.push({g,i,k,loss:a.loss,before:a.before,after:a.after,quick:ck.length===g.moves.length&&ck[i]<30});
  });
  g.dg={lv:level,L};return L;
}
/* Bilan sur les parties analysées, les plus récentes comptant davantage */
function profile(){
  const G=games.filter(g=>g.end&&done(g)&&g.moves.length>=10),W={};let q=0,all=0,tw=0;
  G.forEach((g,n)=>{const w=.94**n;tw+=w;for(const e of diagnose(g)){const x=W[e.k]??={k:e.k,s:0,n:0,E:[],rec:0,old:0};x.s+=e.loss*w;x.n++;x.E.push(e);n<G.length/2?x.rec+=e.loss:x.old+=e.loss;all++;if(e.quick)q++}});
  const half=Math.ceil(G.length/2),L=Object.values(W).map(x=>({...x,s:x.s/tw*100,rec:x.rec/half*100,old:x.old/Math.max(1,G.length-half)*100})).sort((a,b)=>b.s-a.s),real=L.filter(x=>x.n>1);
  const op={};for(const g of G){const c=mine(g),i=Math.min(20,g.fens.length-1),n=g.opening.split(':')[0];if(!n)continue;const x=op[n+c]??={n,c,v:0,k:0};x.v+=c==='w'?g.V?.[i]??(analyse(g),g.V[i]):1-(g.V?.[i]??(analyse(g),g.V[i]));x.k++}
  const bad=Object.values(op).filter(x=>x.k>=3&&x.v/x.k<.46).sort((a,b)=>a.v/a.k-b.v/b.k)[0];
  return{G,L:real.length?real:L,q,all,bad};
}

/* ---------- mémoire de l'élève ---------- */
const DAY=864e5,today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
let tr=store.get('train')||{};tr.it??={};tr.seen??=[];tr.log??={};tr.th??={};
const saveTr=()=>store.set('train',tr);
const PZ={};
async function puzzles(t){if(PZ[t])return PZ[t];if(!FILES.pz?.[t])return[];try{const r=await fetch(FILES.pz[t]);if(!r.ok)throw 0;return PZ[t]=await r.json()}catch{return[]}}
const ownId=e=>e.g.id+':'+e.i;
const due=e=>{const s=tr.it[ownId(e)];return!s||s.d<=Date.now()};
/* Erreurs utiles à rejouer : la position était encore jouable et l'erreur a vraiment coûté */
const useful=e=>e.loss>=.08&&e.before>=.2&&e.g.ev[e.i][0].pv[0];

async function session(only){
  const P=profile(),L=only?P.L.filter(x=>x.k===only):P.L.slice(0,3),N=only?8:10;if(!L.length&&only)L.push({k:only,E:[],s:1});
  if(!tr.r){const g=P.G[0]||games[0],R=g&&+g[mine(g)==='w'?'white':'black'].rating;tr.r=Math.max(600,Math.min(2100,(R||900)+100))}
  const tot=L.reduce((a,x)=>a+x.s,0)||1;
  let own=L.flatMap(x=>x.E.filter(e=>useful(e)&&due(e)).map(e=>({type:'own',e,k:x.k,w:e.loss*(1+x.s/tot)}))).sort((a,b)=>b.w-a.w);
  const pz=[],seen=new Set(tr.seen);
  const want=Math.max(N-own.length,Math.ceil(N/2));
  for(const x of L){const n=Math.max(1,Math.round(want*x.s/tot)),T=WEAK[x.k].pz,sets=await Promise.all(T.map(puzzles));
    for(let i=0;i<n;i++){const t=i%T.length,free=sets[t].filter(p=>!seen.has(p[0]));if(!free.length)continue;
      const near=free.sort((a,b)=>Math.abs(a[3]-tr.r)-Math.abs(b[3]-tr.r)).slice(0,12),p=near[Math.floor(Math.random()*near.length)];seen.add(p[0]);pz.push({type:'pz',p,t:T[t],k:x.k})}}
  own=own.slice(0,Math.max(N-pz.length,Math.floor(N/2)));
  const out=[];while((own.length||pz.length)&&out.length<N){if(own.length)out.push(own.shift());if(pz.length&&out.length<N)out.push(pz.shift())}
  return out;
}

/* ---------- déroulé d'une séance ---------- */
let T=null,mode='games';
async function startSession(only){
  $('train').innerHTML='<div class="card"><p>Je prépare ta séance…</p></div>';
  const list=await session(only);
  if(!list.length){T=null;drawTrain('Rien à réviser pour l’instant : tes erreurs sont programmées pour plus tard. Rejoue une partie, ou reviens demain.');return}
  T={list,k:0,res:[],only};loadEx();
}
function loadEx(){
  const x=T.list[T.k];T.x=x;x.tries=0;x.hint=0;x.helped=false;x.step=0;x.done=false;x.wait=false;x.sel=null;x.msg='';x.hl=[];
  if(x.type==='own'){const{g,i}=x.e;x.fen=g.fens[i];x.me=mine(g);x.sol=[g.ev[i][0].pv[0]];if(i)x.hl=[g.moves[i-1].from,g.moves[i-1].to]}
  else{const mv=x.p[2].split(' ');x.start=x.p[1];x.fen=x.start;x.me=turn(x.start)==='w'?'b':'w';x.all=mv;x.sol=mv.slice(1);x.wait=true;
    setTimeout(()=>{if(T?.x!==x)return;advance(x,mv[0]);x.wait=false;drawEx()},650)}
  drawEx();scrollTo(0,0);
}
function advance(x,u){const m=play(x.fen,u);x.fen=m.after;x.hl=[m.from,m.to];x.move=m;return m}
function tapEx(s){
  const x=T.x;if(x.done||x.wait)return;const c=new Chess(x.fen),p=c.get(s);
  if(p&&p.color===x.me){x.sel=x.sel===s?null:s;return drawEx()}
  if(!x.sel)return;let m;try{m=c.move({from:x.sel,to:s,promotion:'q'})}catch{x.sel=null;return drawEx()}
  x.sel=null;answer(x,m);
}
async function answer(x,m){
  const u=toUci(m),fen=x.fen,good=x.sol[x.step];let ok=u===good||(x.type==='pz'&&new Chess(m.after).isCheckmate()),ev=null;
  x.fen=m.after;x.hl=[m.from,m.to];x.move=m;x.wait=true;
  if(!ok){
    x.msg='Je vérifie ton coup…';x.bad=false;drawEx();ev=await evalPos(m.after);if(T?.x!==x)return;
    if(x.type==='own'){const me=v=>x.me==='w'?v:1-v;ok=me(win(x.e.g.ev[x.e.i][0],x.me))-me(win(ev[0],turn(m.after)))<=.03}
  }
  if(ok){
    x.step+=x.type==='pz'?2:1;x.bad=false;
    if(x.step>=x.sol.length||new Chess(x.fen).isGameOver())return finish(x,true,m);
    x.msg='Oui, continue.';x.hint=0;drawEx();setTimeout(()=>{if(T?.x!==x)return;advance(x,x.sol[x.step-1]);x.wait=false;drawEx()},600);return;
  }
  x.tries++;x.bad=true;const r=ev?.[0],san=fr(m.san);let why='';
  if(r?.mate>0)why=`il permet un mat en ${r.mate}, qui commence par ${sanLine(m.after,r.pv,1)[0]}`;
  else if(r?.pv[0]){const v=new Chess(m.after).get(r.pv[0].slice(2,4));why=`l’adversaire répond ${sanLine(m.after,r.pv,1)[0]}${v?` et prend ${v.type==='q'||v.type==='r'?'la':'le'} ${NOM[v.type]}`:''}`}
  x.msg=`Pas ${san}${why?' : '+why:''}. Essaie encore.`;drawEx();
  setTimeout(()=>{if(T?.x!==x||x.done)return;x.fen=fen;x.hl=[];x.wait=false;drawEx()},1500);
}
function hint(x){x.hint++;x.helped=true;const u=x.sol[x.step];x.sel=null;x.hl=x.hint>1?[u.slice(0,2),u.slice(2,4)]:[u.slice(0,2)];x.msg=x.hint>1?'La flèche te montre le coup : joue-le.':`${WEAK[x.k].how[0]} C’est la pièce surlignée qui doit jouer.`;drawEx()}
function giveUp(x){x.tries++;x.wait=true;x.msg='Regarde bien la solution.';const run=()=>{if(T?.x!==x)return;const u=x.sol[x.type==='pz'?x.step:0];advance(x,u);x.step++;if(x.type==='pz'&&x.step<x.sol.length){drawEx();setTimeout(run,900)}else finish(x,false,x.move)};run()}
function finish(x,ok,m){
  const first=ok&&!x.tries&&!x.helped;x.done=true;x.ok=first;x.wait=false;x.last=m;T.res[T.k]=first;
  const d=tr.log[today()]??=[0,0];d[1]++;if(first)d[0]++;const h=tr.th[x.k]??=[0,0];h[1]++;if(first)h[0]++;
  if(x.type==='own'){const s=tr.it[ownId(x.e)]??={l:0};s.l=first?s.l+1:0;s.d=Date.now()+(first?[1,3,7,21,60][Math.min(4,s.l-1)]:.4)*DAY}
  else{const e=1/(1+10**((x.p[3]-tr.r)/400));tr.r=Math.round(Math.max(400,Math.min(2600,tr.r+40*((first?1:0)-e))));tr.seen.push(x.p[0]);if(tr.seen.length>2000)tr.seen.splice(0,500)}
  saveTr();drawEx();
}

/* ---------- affichage ---------- */
function drawEx(){
  const x=T.x,W=WEAK[x.k],b=$('tboard');let head,intro='';
  if(x.type==='own'){const{g,i}=x.e,op=g[x.me==='w'?'black':'white'].username;head='Ta partie contre '+esc(op);intro=`Coup ${g.fens[i].split(' ')[5]}. Tu avais joué <b>${esc(fr(g.moves[i].san))}</b>, et tes chances de gain sont passées de ${Math.round(x.e.before*100)} % à ${Math.round(x.e.after*100)} %. Trouve mieux.`}
  else{head='Exercice ciblé';intro=`Trouve le meilleur coup pour les ${x.me==='w'?'Blancs':'Noirs'}${x.sol.length>1?', puis continue jusqu’au bout':''}.`}
  let body;
  if(x.done){
    const last=T.k===T.list.length-1;let ex='';
    if(x.type==='own'){const l=sanLine(x.e.g.fens[x.e.i],x.e.g.ev[x.e.i][0].pv);ex=`<p>Le moteur recommandait <b>${esc(l[0])}</b>.</p><p class="pv">Suite : ${esc(l.join(' '))}</p>`}
    else ex=`<p>Thème : <b>${PZN[x.t]}</b>.</p><p class="pv">Solution : ${esc(sanLine(play(x.start,x.all[0]).after,x.sol,9).join(' '))}</p>`;
    body=`<h2>${badge(x.ok?'best':x.tries?'mistake':'good')}<span>${x.ok?'Trouvé du premier coup':'À revoir'}</span></h2>${ex}<div class="acts"><button class="go" data-t="next">${last?'Voir le résultat':'Suivant'}</button>${x.type==='own'?'<button data-t="see">Revoir la partie</button>':''}</div><p><b>À retenir.</b> ${x.ok?'':W.why+' '}${W.how[1]}</p>${x.type==='own'?`<p class="pv">${x.ok?'Je te la reproposerai plus tard pour vérifier que c’est acquis.':'Tu la reverras à une prochaine séance.'}</p>`:''}`;
  }else body=`<h2>${head}</h2><p>${intro}</p><p class="${x.bad?'bad':'pv'}" role="status">${esc(x.msg)||'Travail en cours : '+W.t.toLowerCase()+'.'}</p><div class="acts"><button data-t="hint" ${x.wait||x.hint>1?'disabled':''}>Indice</button><button data-t="sol" ${x.wait?'disabled':''}>Solution</button></div>`;
  if(!b){$('train').innerHTML='<div id="ex"><div class="exh"><button data-t="quit">Quitter</button><div id="dots" role="img"></div></div><div class="exg"><div class="board" id="tboard"></div><div class="card" id="tcard"></div></div></div>'}
  $('dots').setAttribute('aria-label',`Exercice ${T.k+1} sur ${T.list.length}`);
  $('dots').innerHTML=T.list.map((_,i)=>`<i class="${T.res[i]===true?'ok':T.res[i]===false?'ko':i===T.k?'on':''}"></i>`).join('');
  $('tcard').innerHTML=body;
  const u=x.hint>1&&!x.done?x.sol[x.step]:null;
  const html=grid(x.fen,{flip:x.me==='b',sel:x.sel,hl:x.hl,c:x.bad&&x.wait?'#e23b36':x.done&&x.ok?'#2fa84f':'#ffd60a',arrow:u});
  if(x.html!==html){$('tboard').innerHTML=html;if(x.move&&x.shown!==x.move){glide($('tboard'),x.move.from,x.move.to);x.shown=x.move}x.html=html}
}
function endSession(){
  const n=T.res.filter(Boolean).length,N=T.list.length,miss={};T.list.forEach((x,i)=>{if(!T.res[i])miss[x.k]=(miss[x.k]||0)+1});
  const k=Object.keys(miss).sort((a,b)=>miss[b]-miss[a])[0];
  $('train').innerHTML=`<div class="card end">${ringSvg(100*n/N,n+'/'+N)}<h2>${n===N?'Séance parfaite':n>=N*.7?'Très bonne séance':'Séance terminée'}</h2><p>${k?`À retravailler en priorité : <b>${WEAK[k].t.toLowerCase()}</b>. ${WEAK[k].how[0]}`:'Tout trouvé du premier coup. Les prochains exercices seront un peu plus difficiles.'}</p><p class="pv">Les positions ratées reviendront dans une prochaine séance.</p><div class="acts"><button class="go" data-t="again">Nouvelle séance</button><button data-t="quit">Terminer</button></div></div>`;
  T=null;
}
const ringSvg=(x,txt)=>`<div class="ring" style="--rc:${x>=80?'#34c759':x>=50?'#ff9f0a':'#ff453a'}"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="46"/>${x?`<circle cx="55" cy="55" r="46" stroke-dasharray="289" stroke-dashoffset="${289*(1-x/100)}"/>`:''}</svg><b>${txt}</b></div>`;
/* Fiches dépliées par l'élève, gardées quand le diagnostic se met à jour */
const unfold=new Set();
function streak(){let n=0,d=new Date();const k=()=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();if(!tr.log[k()])d.setDate(d.getDate()-1);while(tr.log[k()]){n++;d.setDate(d.getDate()-1)}return n}
function drawTrain(note){
  if(mode!=='train'||T)return;const P=profile(),n=P.G.length,tot=games.filter(g=>g.end&&!g.bad).length,box=$('train');
  if(!user||!tot){box.innerHTML='<div class="card"><h2>Ton entraînement personnalisé</h2><p>Entre ton pseudo Chess.com dans les réglages : je chercherai tes points faibles dans tes parties.</p><div class="acts"><button class="go" data-t="set">Ouvrir les réglages</button></div></div>';return}
  const prog=n<tot?`<div class="tp"><i style="width:${100*n/tot}%"></i></div><p class="pv">${n} parties analysées sur ${tot}. Garde cette page ouverte : le diagnostic s’affine tout seul.</p>`:`<p class="pv">Diagnostic établi sur tes ${n} dernières parties.</p>`;
  if(n<3){box.innerHTML=`<div class="card"><h2>J’étudie tes parties</h2><p>Il me faut au moins 3 parties analysées pour trouver tes vrais points faibles.</p>${prog}</div>`;return}
  const L=P.L.slice(0,4),mx=L[0]?.s||1,l=tr.log[today()],al=Object.values(tr.log).reduce((a,x)=>[a[0]+x[0],a[1]+x[1]],[0,0]);
  if(!L.length){box.innerHTML=`<div class="card"><h2>Aucune faiblesse nette</h2><p>Je n’ai pas trouvé d’erreur qui se répète.</p>${prog}</div>`;return}
  const top=WEAK[L[0].k];
  box.innerHTML=`${note?`<div class="card"><p style="margin:0">${esc(note)}</p></div>`:''}
<div class="card hero"><p class="pv">Ta priorité</p><h2>${top.t}</h2><p>${L[0].n} fois dans tes ${n} dernières parties. ${top.why}</p><div class="acts"><button class="go" data-t="start">Commencer ma séance</button></div><p class="pv">10 exercices : tes propres erreurs, puis des positions du même type à ton niveau.</p>${prog}</div>
<h2 class="sec">Tes points faibles</h2><div class="wk">${L.map((x,i)=>{const W=WEAK[x.k],h=tr.th[x.k],td=n>=8&&x.old?x.rec<x.old*.7?['En progrès','up']:x.rec>x.old*1.4?['En hausse, attention','dn']:['Stable','']:null,e=[...x.E].sort((a,b)=>b.loss-a.loss)[0];
return`<details class="card" data-k="${x.k}" ${(unfold.size?unfold.has(x.k):!i)?'open':''}><summary><span><b>${W.t}</b><small>${x.n} erreur${x.n>1?'s':''}${td?` · <span class="${td[1]}">${td[0]}</span>`:''}</small><span class="wb"><i style="width:${Math.max(6,100*x.s/mx)}%"></i></span></span><svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary><p class="pv">Coût moyen : ${x.s.toFixed(1).replace('.',',')} points de chances de gain par partie</p><p>${W.why}</p><ol>${W.how.map(s=>`<li>${s}</li>`).join('')}</ol><p>Exemple : contre ${esc(e.g[mine(e.g)==='w'?'black':'white'].username)}, coup ${e.g.fens[e.i].split(' ')[5]}, tu as joué <b>${esc(fr(e.g.moves[e.i].san))}</b>.</p>${h?`<p class="pv">À l’entraînement : ${h[0]} réussis du premier coup sur ${h[1]}</p>`:''}<div class="acts"><button class="go" data-t="only" data-k="${x.k}">Travailler ce point</button><button data-t="eg" data-k="${x.k}">Voir l’exemple</button></div></details>`}).join('')}</div>
${P.q>=3&&P.q/P.all>=.3||P.bad?`<h2 class="sec">Aussi remarqué</h2><div class="card">${P.q>=3&&P.q/P.all>=.3?`<p><b>La pendule te coûte cher.</b> ${P.q} de tes ${P.all} erreurs arrivent avec moins de 30 secondes. Joue plus vite les coups évidents du début, ou choisis une cadence avec incrément.</p>`:''}${P.bad?`<p><b>${esc(P.bad.n)} avec les ${P.bad.c==='w'?'Blancs':'Noirs'}.</b> Après 10 coups, tu n’as en moyenne que ${Math.round(100*P.bad.v/P.bad.k)} % de chances de gain (${P.bad.k} parties). Apprends les premiers coups de cette ouverture, ou essaie-en une autre.</p>`:''}</div>`:''}
<h2 class="sec">Tes progrès</h2><div class="card stats"><div><b>${streak()}</b><span>${streak()>1?'jours':'jour'} de suite</span></div><div><b>${l?l[1]:0}</b><span>exercices aujourd’hui</span></div><div><b>${al[1]?Math.round(100*al[0]/al[1])+' %':'–'}</b><span>réussis du premier coup</span></div></div>
<a class="btn alt" data-t="coach" href="https://claude.ai/new" target="_blank" rel="noopener">En discuter avec mon prof</a>`;
}
function coachText(){const P=profile();return['Tu es mon professeur d’échecs. Voici le diagnostic calculé par Stockfish sur mes '+P.G.length+' dernières parties. Réponds en français, simplement, et ne suppose rien qui ne soit pas dans ces données.','',...P.L.slice(0,5).map((x,i)=>`${i+1}. ${WEAK[x.k].t} : ${x.n} erreurs, ${x.s.toFixed(1)} points de chances de gain perdus par partie. Exemples : ${[...x.E].sort((a,b)=>b.loss-a.loss).slice(0,2).map(e=>`FEN ${e.g.fens[e.i]}, joué ${fr(e.g.moves[e.i].san)}, meilleur ${sanLine(e.g.fens[e.i],e.g.ev[e.i][0].pv,3).join(' ')}`).join(' ; ')}`),'','Ma question : fais-moi un plan d’entraînement court pour cette semaine, à partir de ces points faibles.'].join('\n')}
function setMode(m){
  mode=m;stop();for(const b of $('views').children){const on=b.dataset.m===m;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1}
  document.querySelector('main').hidden=document.querySelector('nav').hidden=m==='train';$('train').hidden=m!=='train';scrollTo(0,0);
  if(m==='train'){if(T)drawEx();else drawTrain();pump()}else render();
}
$('views').onclick=e=>{const b=e.target.closest('[data-m]');if(b)setMode(b.dataset.m)};
$('views').onkeydown=e=>{if(/Arrow(Left|Right)/.test(e.key)){e.stopPropagation();setMode(mode==='train'?'games':'train');$('views').querySelector('[aria-selected=true]').focus()}};
const showGame=e=>{open(e.g);ply=e.i+1;setMode('games')};
$('train').onclick=e=>{
  const d=e.target.closest('summary')?.parentNode;if(d){d.open?unfold.delete(d.dataset.k):unfold.add(d.dataset.k);return}
  const s=e.target.closest('#tboard [data-s]');if(s&&T)return tapEx(s.dataset.s);
  const b=e.target.closest('[data-t]');if(!b||b.disabled)return;const x=T?.x;
  ({start:()=>startSession(),again:()=>startSession(),only:()=>startSession(b.dataset.k),set:()=>$('set').showModal(),quit:()=>{T=null;$('train').innerHTML='';drawTrain()},
    hint:()=>hint(x),sol:()=>giveUp(x),next:()=>{if(T.k===T.list.length-1)return endSession();T.k++;loadEx()},see:()=>showGame(x.e),
    eg:()=>showGame([...profile().L.find(w=>w.k===b.dataset.k).E].sort((a,b)=>b.loss-a.loss)[0]),
    coach:()=>{const t=coachText();b.href='https://claude.ai/new?q='+encodeURIComponent(t);try{navigator.clipboard.writeText(t).catch(()=>{})}catch{}}})[b.dataset.t]?.();
};
