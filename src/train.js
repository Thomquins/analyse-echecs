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
let memo={};
function profile(){
  const sig=level+user+Object.keys(BOOK).length+games.map(g=>g.end&&done(g)?g.id:'').join();if(memo.sig===sig)return memo.P;
  const G=games.filter(g=>g.end&&done(g)&&g.moves.length>=10),W={};let q=0,all=0,tw=0;
  G.forEach((g,n)=>{const w=.94**n;tw+=w;for(const e of diagnose(g)){const x=W[e.k]??={k:e.k,s:0,n:0,E:[],rec:0,old:0};x.s+=e.loss*w;x.n++;x.E.push(e);n<G.length/2?x.rec+=e.loss:x.old+=e.loss;all++;if(e.quick)q++}});
  const half=Math.ceil(G.length/2),L=Object.values(W).map(x=>({...x,s:x.s/tw*100,rec:x.rec/half*100,old:x.old/Math.max(1,G.length-half)*100})).sort((a,b)=>b.s-a.s),real=L.filter(x=>x.n>1);
  const op={};for(const g of G){const c=mine(g),i=Math.min(20,g.fens.length-1),n=g.opening.split(':')[0];if(!n)continue;const x=op[n+c]??={n,c,v:0,k:0};x.v+=c==='w'?g.V?.[i]??(analyse(g),g.V[i]):1-(g.V?.[i]??(analyse(g),g.V[i]));x.k++}
  const bad=Object.values(op).filter(x=>x.k>=3&&x.v/x.k<.46).sort((a,b)=>a.v/a.k-b.v/b.k)[0];
  memo={sig,P:{G,L:real.length?real:L,q,all,bad}};return memo.P;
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
  const x=T.list[T.k];T.x=x;Object.assign(x,{tries:0,hint:0,helped:false,step:0,done:false,wait:false,sel:null,msg:'',hl:[],fail:null,steps:null,view:0,free:null,wrongs:[],more:null});
  if(x.type==='own'){const{g,i}=x.e;x.fen=x.base=g.fens[i];x.me=mine(g);x.sol=[g.ev[i][0].pv[0]];x.line=g.ev[i][0].pv.slice(0,5);if(i)x.hl=[g.moves[i-1].from,g.moves[i-1].to]}
  else{const mv=x.p[2].split(' ');x.start=x.p[1];x.fen=x.start;x.me=turn(x.start)==='w'?'b':'w';x.sol=x.line=mv.slice(1);x.wait=true;x.base=play(x.start,mv[0]).after;
    setTimeout(()=>{if(T?.x!==x)return;advance(x,mv[0]);x.wait=false;drawEx()},350)}
  drawEx();scrollTo(0,0);
}
function advance(x,u){const m=play(x.fen,u);x.fen=m.after;x.hl=[m.from,m.to];x.move=m;return m}
const badMove=x=>{if(!x.fail)return;x.fen=x.fail.fen;x.hl=[];x.fail=null;x.msg='Cherche un autre coup.';x.bad=false};
function tapEx(s){
  const x=T.x;if(x.wait||x.free?.busy)return;
  if(x.done&&!x.free){ /* leçon : on part de la position affichée, ou du départ si c'est là que la pièce peut jouer */
    const f=x.steps[x.view]?.fen||x.base,p=new Chess(f).get(s),q=new Chess(x.base).get(s);
    if(p&&p.color===turn(f))openFree(x,f);else if(q&&q.color===x.me)openFree(x,x.base);else return}
  if(x.fail)badMove(x);
  const F=x.free,f=F?freeFen(F):x.fen,c=new Chess(f),p=c.get(s);
  if(p&&p.color===turn(f)&&(F||p.color===x.me)){x.sel=x.sel===s?null:s;return drawEx()}
  if(!x.sel)return drawEx();let m;try{m=c.move({from:x.sel,to:s,promotion:'q'})}catch{x.sel=null;return drawEx()}
  x.sel=null;F?playFree(x,m):answer(x,m);
}
const says=s=>!s.pick.length?'.':/^c’est/.test(s.pick[0])?' : '+s.pick[0]+'.':' : il '+s.pick[0]+'.';
const chance=(l,f,me)=>{const v=win(l,turn(f));return me==='w'?v:1-v},pct=v=>Math.round(100*v)+' %';
/* Suit la suite du moteur jusqu'au moment où la perte devient visible */
function cost(fen0,L,me){for(let n=1;n<=L.length;n+=2){const b=balance(fen0,L.slice(0,n),me);if(b.mat===false||b.d<=-2)return n}return 0}
/* Pourquoi un coup échoue : la réponse du moteur, expliquée jusqu'à la conséquence */
function refute(m,l,me){
  if(!l?.pv[0])return{why:'',L:[]};const L=lesson(m.after,l.pv.slice(0,7),me),a=L[0],f0=m.before||m.after;if(!a)return{why:'',L};
  const n=cost(f0,L,me),V=n?verdict(f0,L.slice(0,n),me):l.mate>0?`Résultat : mat en ${l.mate}.`:'';
  return{L,u:l.pv[0],n,why:`L’adversaire répond ${a.san}${says(a)} ${n>1?`Puis ${L.slice(1,n).map(s=>s.san).join(', ')}. `:''}${V}`.trim()};
}

/* ---------- bac à sable : l'élève joue son idée, l'adversaire répond, et ainsi de suite ---------- */
const evs=new Map(),evAt=f=>{let p=evs.get(f);if(!p){p=evalPos(f);evs.set(f,p);if(evs.size>200)evs.delete(evs.keys().next().value)}return p};
const freeFen=F=>F.i<0?F.base:F.log[F.i].fen;
function openFree(x,fen){if(x.fail)badMove(x);x.sel=null;x.free={base:fen,log:[],i:-1,busy:false,best:null}}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function playFree(x,m){
  const F=x.free,f0=m.before,live=()=>T?.x===x&&x.free===F;if(!x.done)x.helped=true;
  const my=m.color===x.me,s=lesson(f0,[toUci(m)],x.me)[0];F.log.length=F.i+1;F.log.push(s);F.i++;F.best=null;F.busy=true;s.user=true;drawEx();
  const t=performance.now(),e0=await evAt(f0),e1=await evAt(m.after);if(!live())return;
  const w0=chance(e0[0],f0,m.color),w1=chance(e1[0],m.after,m.color),d=w0-w1,over=new Chess(m.after).isGameOver();
  s.w=my?w1:1-w1;s.g=d<=.03?'best':d<=.08?'good':d<=.2?'mistake':'blunder';s.bad=d>.08;
  s.note=s.bad?ignored(f0,e0[0].pv[0],m):'';
  if(s.bad&&(x.done||f0!==x.base))s.better=lesson(f0,[e0[0].pv[0]],x.me)[0];
  if(s.bad&&my)s.R=refute(m,e1[0],x.me);
  if(over||!e1[0].pv[0]){F.busy=false;return drawEx()}
  drawEx();await pause(Math.max(0,650-(performance.now()-t)));if(!live())return;
  const a=lesson(m.after,[e1[0].pv[0]],x.me)[0];a.w=s.w;F.log.push(a);F.i++;F.busy=false;drawEx();if(!new Chess(a.fen).isGameOver())evAt(a.fen);
}
async function bestFree(x){
  const F=x.free,f=freeFen(F);F.busy=true;drawEx();const e=await evAt(f);if(T?.x!==x||x.free!==F)return;
  F.busy=false;F.best=e[0].pv[0]?{u:e[0].pv[0],s:lesson(f,[e[0].pv[0]],x.me)[0],w:chance(e[0],f,x.me)}:null;drawEx();
}
function undoFree(x){const F=x.free;let i=F.i;while(i>=0&&!F.log[i].user)i--;F.i=Math.max(-1,i-1);F.log.length=F.i+1;F.best=null;x.sel=null;drawEx()}
function freeBody(x){
  const F=x.free,back=x.done?'Revenir à la leçon':'Revenir à l’exercice',s=F.log[F.i],u=s?.user?s:F.log[F.i-1]?.user?F.log[F.i-1]:null,rep=s&&!s.user?s:null,f=freeFen(F),meTurn=turn(f)===x.me,over=new Chess(f).isGameOver();
  let h='Teste ton idée',t=meTurn?'Joue le coup auquel tu penses. L’adversaire te répondra, et tu pourras continuer la partie pour voir où ton idée mène.':'C’est à l’adversaire de jouer. Joue à sa place la réponse qui t’inquiète : tu verras comment la contrer.',c='';
  if(u){
    const my=u.mine;c=u.g||'';h=!u.g?u.san:my?`${u.san} : ${{best:'bonne idée',good:'jouable',mistake:'pas le bon coup',blunder:'ça ne marche pas'}[u.g]}`:`${u.san} : ${u.bad?'mauvaise défense':'bonne défense'}`;
    const P=[];P.push(u.pick.length?(/^c’est/.test(u.pick[0])?CAP(u.pick[0]):(my?'Ton coup ':'Ce coup ')+u.pick[0])+'.':'Ce coup ne crée pas de menace immédiate.');
    if(u.note&&my)P.push(u.note.trim());
    if(rep)P.push(`<b>${rep.mine?'Tu réponds':'L’adversaire répond'} ${esc(rep.san)}</b>${rep.mine?rep.pick.length?' : ton coup '+esc(rep.pick[0])+'.':'.':esc(says(rep))}`);else if(F.busy)P.push(u.g?'L’adversaire réfléchit…':'Je regarde ton coup…');
    if(u.bad&&my&&rep){const R=u.R;P.push(R?.n>1?`<b>Le piège :</b> la suite est ${esc(R.L.slice(1,R.n).map(z=>z.san).join(', '))}. ${esc(verdict(u.m.before,R.L.slice(0,R.n),x.me).replace('Résultat : tu','Au bout, tu'))}`:R?.n?`<b>${esc(verdict(u.m.before,R.L.slice(0,1),x.me))}</b>`:u.w>=.5?'Tu ne perds rien tout de suite, mais tu laisses filer une partie de ton avantage.':'Tu ne perds rien tout de suite, mais l’adversaire prend l’avantage. Continue la partie : tu vas voir où est le problème.')}
    if(u.better&&rep)P.push(`Mieux valait <b>${esc(u.better.san)}</b>${u.better.pick.length?' : ce coup '+esc(u.better.pick[0]):''}.`);
    t=P.map(z=>/^</.test(z)||/<b>/.test(z)?z:esc(z)).join('</p><p>');
  }
  if(F.best)t+=`</p><p class="tipbox">${meTurn?'Le plus fort ici':'Sa meilleure défense'} : <b>${esc(F.best.s.san)}</b>. ${esc(F.best.s.text)}`;
  const w=s?.w,V=F.log.length&&!F.busy?verdict(F.base,F.log.slice(0,F.i+1),x.me).replace('Résultat :','Depuis le début :'):'';
  return`<h2>${c?badge(c):''}<span>${esc(h)}</span></h2><p role="status">${t}</p>${w!==undefined?`<div class="tp"><i style="width:${Math.round(100*w)}%"></i></div><p class="pv">Tes chances de gain : ${pct(w)}. ${over?'':esc(V)}</p>`:''}
${over?'<p><b>La partie est finie.</b> Annule un coup pour essayer autre chose.</p>':u&&!F.busy?`<p><b>${meTurn?'À toi : continue ton idée.':'Joue la suite pour l’adversaire.'}</b></p>`:''}
<div class="acts">${F.i>=0?`<button data-t="undo" ${F.busy?'disabled':''}>Annuler mon coup</button>`:''}${over||(!x.done&&f===x.base)?'':`<button data-t="best" ${F.busy||F.best?'disabled':''}>Que jouer ici ?</button>`}<button class="go" data-t="back">${back}</button></div>
${F.log.length>1?`<h3>Ta variante</h3><div class="steps">${F.log.map((z,i)=>`<button data-t="fstep" data-i="${i}" class="${i===F.i?'on':''}${z.mine?'':' op'}" ${F.busy?'disabled':''}><b>${z.no} ${esc(z.san)}</b><span>${esc(z.text)}</span></button>`).join('')}</div><p class="pv">Touche un coup pour y revenir et essayer autre chose à partir de là.</p>`:''}`;
}
/* Ce qui justifie la solution : la menace à parer, la menace créée, et l'échec des autres coups tentants */
async function explainMore(x){
  const live=()=>T?.x===x,W=x.more={alts:[]},c=new Chess(x.base),s0=x.steps[0],m0=s0.m,sol=toUci(m0);
  const list=[...x.wrongs];if(x.type==='own')list.unshift(x.e.g.moves[x.e.i]);
  const mv=c.moves({verbose:true}).map(m=>({m,v:(VAL[m.captured]||0)*2+(m.san.includes('+')?3:0)+(m.promotion==='q'?9:0),net:(VAL[m.captured]||0)-exchange(m.after,m.to)})).filter(o=>o.v&&o.net>=(o.m.captured?-2:0)&&(!o.m.promotion||o.m.promotion==='q')).sort((a,b)=>b.v-a.v).map(o=>o.m);
  const seen=new Set([sol,x.sol[0]]),pick=[];for(const m of [...list,...mv]){const u=toUci(m);if(!seen.has(u)&&pick.length<3){seen.add(u);pick.push(m)}}
  const own=x.type==='own'&&toUci(x.e.g.moves[x.e.i]);
  W.alts=pick.map(m=>({m,san:fr(m.san),tag:toUci(m)===own?'ton coup dans la partie':x.wrongs.some(z=>toUci(z)===toUci(m))?'ton essai':''}));W.busy=true;drawEx();
  const base=x.type==='own'?x.e.g.ev[x.e.i]:await evAt(x.base);if(!live())return;const w0=chance(base[0],x.base,x.me);
  for(const a of W.alts){
    const e=toUci(a.m)===own?x.e.g.ev[x.e.i+1]:await evAt(a.m.after);if(!live())return;const w=chance(e[0],a.m.after,x.me),d=w0-w;
    a.t=d<=.05?`Ce coup marche presque aussi bien (${pct(w)} de chances de gain).`:`${ignored(x.base,sol,a.m)}${refute(a.m,e[0],x.me).why||'Ce coup laisse passer la bonne occasion.'} Chances de gain : ${pct(w)}, contre ${pct(w0)} avec ${s0.san}.`;show();
  }
  const pass=async f=>{const z=flipTurn(f),e=await evAt(z);return live()&&e[0].pv[0]?{z,e:e[0],L:lesson(z,e[0].pv.slice(0,3),x.me)}:null};
  if(!c.inCheck()){const r=await pass(x.base);if(!live())return;const b=r&&r.L.length&&balance(r.z,r.L.slice(0,1),x.me);
    if(b&&(b.mat===false||b.d<=-2||r.e.mate>0&&r.e.mate<4))W.danger=`Avant ton coup, l’adversaire menaçait ${r.L[0].san}${says(r.L[0])}${r.e.mate>1?` C’était le début d’un mat en ${r.e.mate}.`:''}`}
  if(!/[+#]/.test(m0.san)){const r=await pass(m0.after);if(!live())return;const b=r&&r.L.length&&balance(r.z,r.L.slice(0,1),x.me);
    if(b&&(b.mat||b.d>=2||r.e.mate>0&&r.e.mate<4))W.threat=`Après ${s0.san}, tu menaces ${r.L[0].san}${/^c’est/.test(r.L[0].pick[0]||'')?' : '+r.L[0].pick[0]:r.L[0].pick.length?' : ce coup '+r.L[0].pick[0]:''}.${r.e.mate>1?` C’est le début d’un mat en ${r.e.mate}.`:''} L’adversaire est donc obligé de réagir.`}
  W.busy=false;show();
  function show(){if(!x.free)drawEx()}
}
async function answer(x,m){
  const u=toUci(m),fen=x.fen,good=x.sol[x.step];let ok=u===good||(x.type==='pz'&&new Chess(m.after).isCheckmate()),ev=null;
  x.fen=m.after;x.hl=[m.from,m.to];x.move=m;x.wait=true;x.bad=false;
  if(!ok){
    x.msg='Je regarde ton coup…';drawEx();ev=await evalPos(m.after);if(T?.x!==x)return;
    if(x.type==='own'){const me=v=>x.me==='w'?v:1-v;ok=me(win(x.e.g.ev[x.e.i][0],x.me))-me(win(ev[0],turn(m.after)))<=.03;if(ok&&u!==good){x.alt=m;x.line=[u,...ev[0].pv.slice(0,4)]}}
  }
  if(ok){
    x.step+=x.type==='pz'?2:1;
    if(x.step>=x.sol.length||new Chess(x.fen).isGameOver())return finish(x,true,m);
    x.msg=`Oui. ${lesson(fen,[u],x.me)[0].text} Et ensuite ?`;x.hint=0;drawEx();setTimeout(()=>{if(T?.x!==x)return;advance(x,x.sol[x.step-1]);x.wait=false;drawEx()},450);return;
  }
  x.tries++;x.bad=true;x.wait=false;x.wrongs.push(m);const R=refute(m,ev?.[0],x.me);x.fail={fen,m,u:R.u,san:fr(m.san),why:((ignored(fen,good,m)+R.why)||'Ce coup laisse passer la bonne occasion.')+(ev&&!/mat en/.test(R.why)?` Il te resterait ${Math.round(100*(x.me==='w'?win(ev[0],turn(m.after)):1-win(ev[0],turn(m.after))))} % de chances de gain.`:'')};drawEx();
}
/* Trois indices : une question, la pièce, puis le coup */
function hint(x){x.hint++;x.helped=true;if(x.fail)badMove(x);const u=x.sol[x.step];x.sel=null;x.hl=x.hint>2?[u.slice(0,2),u.slice(2,4)]:x.hint>1?[u.slice(0,2)]:x.hl;
  const k=mainFact(facts(x.fen,u).F)?.[0];x.msg=x.hint>2?'La flèche te montre le coup. Joue-le, je t’explique ensuite.':x.hint>1?'C’est la pièce surlignée qui doit jouer. Où ?':GUIDE[k]||'Compare d’abord les échecs, puis les captures, puis les menaces.';drawEx()}
function giveUp(x){x.tries++;if(x.fail)badMove(x);finish(x,false,null)}
function finish(x,ok,m){
  const first=ok&&!x.tries&&!x.helped;x.done=true;x.ok=first;x.wait=false;x.fail=null;x.sel=null;
  if(x.type==='pz')x.line=x.sol;x.steps=lesson(x.base,x.line,x.me);x.txt=texts(x);x.view=ok&&x.type==='pz'?x.steps.length-1:0;T.res[T.k]=first;
  const d=tr.log[today()]??=[0,0];d[1]++;if(first)d[0]++;const h=tr.th[x.k]??=[0,0];h[1]++;if(first)h[0]++;
  if(x.type==='own'){const s=tr.it[ownId(x.e)]??={l:0};s.l=first?s.l+1:0;s.d=Date.now()+(first?[1,3,7,21,60][Math.min(4,s.l-1)]:.4)*DAY}
  else{const e=1/(1+10**((x.p[3]-tr.r)/400));tr.r=Math.round(Math.max(400,Math.min(2600,tr.r+40*((first?1:0)-e))));tr.seen.push(x.p[0]);if(tr.seen.length>2000)tr.seen.splice(0,500)}
  saveTr();drawEx();explainMore(x);
}

/* ---------- affichage ---------- */
/* Textes de la leçon, calculés une seule fois */
function texts(x){
  const V=verdict(x.base,x.steps,x.me,true),key=keyIdea(x.steps);  return{V,key};
}
function drawEx(){
  const x=T.x,W=WEAK[x.k],b=$('tboard');let head,intro='';
  if(x.type==='own'){const{g,i}=x.e,op=g[x.me==='w'?'black':'white'].username;head='Ta partie contre '+esc(op);intro=`Coup ${g.fens[i].split(' ')[5]}. Tu avais joué <b>${esc(fr(g.moves[i].san))}</b>, et tes chances de gain sont passées de ${Math.round(x.e.before*100)} % à ${Math.round(x.e.after*100)} %. Trouve mieux.`}
  else{head='Exercice ciblé';intro=`Trouve le meilleur coup pour les ${x.me==='w'?'Blancs':'Noirs'}${x.sol.length>1?', puis continue jusqu’au bout':''}.`}
  let body;
  if(x.free){body=freeBody(x);
  }else if(x.done){
    const last=T.k===T.list.length-1,{V,key}=x.txt,W=x.more||{alts:[]};
    body=`<h2>${badge(x.ok?'best':x.tries?'mistake':'good')}<span>${x.ok?'Trouvé du premier coup':x.tries?'On regarde ensemble':'Trouvé avec un indice'}</span></h2>
${W.danger?`<h3>Le problème à régler</h3><p>${esc(W.danger)}</p>`:''}<h3>Pourquoi ça marche</h3><div class="steps">${x.steps.map((s,i)=>`<button data-t="step" data-i="${i}" class="${i===x.view?'on':''}${s.mine?'':' op'}"><b>${s.no} ${esc(s.san)}</b><span>${esc(s.text)}</span></button>`).join('')}</div>
<div class="walk"><button data-t="prev" aria-label="Étape précédente" ${x.view<0?'disabled':''}>◀</button><button data-t="fwd" aria-label="Étape suivante" ${x.view>=x.steps.length-1?'disabled':''}>▶</button><button class="go" data-t="next">${last?'Résultat':'Suivant'}</button></div>
<p>${V?`<b>${V}</b> `:''}${x.type==='own'&&!V.includes('mat')?`Avec ce coup, tes chances de gain sont de ${Math.round(x.e.before*100)} %.`:''}</p>
${W.threat?`<h3>Ce que ce coup prépare</h3><p>${esc(W.threat)}</p>`:''}
${W.alts.length?`<h3>Pourquoi pas un autre coup ?</h3><div class="steps alts">${W.alts.map((a,i)=>`<button data-t="alt" data-i="${i}"><b>${esc(a.san)}</b><span>${a.tag?`<small>${a.tag}</small>`:''}${a.t?esc(a.t):'Je regarde…'}<i>Le jouer pour voir</i></span></button>`).join('')}</div>`:''}
<h3>À repérer la prochaine fois</h3><p>${LESSON[key]||'Quand aucune capture ni menace ne saute aux yeux, cherche ta pièce la moins utile et améliore-la.'}</p>
<div class="acts"><button class="go" data-t="free">Tester mes idées</button><a class="btn alt2" data-t="askex" href="https://claude.ai/new" target="_blank" rel="noopener">Demander au prof</a>${x.type==='own'?'<button data-t="see">Revoir la partie</button>':''}</div>`;
  }else if(x.fail)body=`<h2>${badge('mistake')}<span>Pas ${esc(x.fail.san)}</span></h2><p role="status">${esc(x.fail.why)}</p><p class="pv">La flèche rouge montre sa réponse.</p><div class="acts"><button class="go" data-t="cont">Continuer pour voir</button><button data-t="retry">Réessayer</button><button data-t="hint">Indice</button><button data-t="sol">Explique-moi la solution</button></div>`;
  else body=`<h2>${head}</h2><p>${intro}</p>${x.msg?`<p class="tipbox" role="status">${esc(x.msg)}</p>`:''}<div class="acts"><button data-t="hint" ${x.wait||x.hint>2?'disabled':''}>${x.hint?'Autre indice':'Indice'}</button><button data-t="sol" ${x.wait?'disabled':''}>Explique-moi</button><button data-t="free" ${x.wait?'disabled':''}>Tester une idée</button></div>`;
  body=body.replace(/ ([?!:;%»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
  if(!b){$('train').innerHTML='<div id="ex"><div class="exh"><button data-t="quit">Quitter</button><div id="dots" role="img"></div></div><div class="exg"><div class="board" id="tboard"></div><div class="card" id="tcard"></div></div></div>'}
  $('dots').setAttribute('aria-label',`Exercice ${T.k+1} sur ${T.list.length}`);
  $('dots').innerHTML=T.list.map((_,i)=>`<i class="${T.res[i]===true?'ok':T.res[i]===false?'ko':i===T.k?'on':''}"></i>`).join('');
  $('tcard').innerHTML=body;
  let fen=x.fen,hl=x.hl,arrow=x.hint>2?x.sol[x.step]:null,bad=false,c='#ffd60a',mv=x.move;
  if(x.fail){arrow=x.fail.u;bad=true;c='#e23b36'}
  else if(x.free){const F=x.free,z=F.log[F.i];fen=freeFen(F);arrow=F.best?.u;mv=z?.m;hl=z?[z.m.from,z.m.to]:[];if(z?.bad&&z.mine)c='#e23b36'}
  else if(x.done){const s=x.steps[x.view];fen=s?s.fen:x.base;hl=s?[s.m.from,s.m.to]:[];mv=s?.m;c=s&&!s.mine?'#ffd60a':'#2fa84f';arrow=s?null:x.line[0]}
  const[h,e]=grid(fen,{flip:x.me==='b',sel:x.sel,hl,c,arrow,bad}),B=$('tboard');
  if(x.html!==h+e){patch(B,h,e);if(mv&&x.shown!==mv&&new Chess(fen).get(mv.to)?.color===mv.color)glide(B,mv.from,mv.to);x.shown=mv;x.html=h+e}
}
function endSession(){
  const n=T.res.filter(Boolean).length,N=T.list.length,miss={};T.list.forEach((x,i)=>{if(!T.res[i])miss[x.k]=(miss[x.k]||0)+1});
  const k=Object.keys(miss).sort((a,b)=>miss[b]-miss[a])[0];
  $('train').innerHTML=`<div class="card end">${ringSvg(100*n/N,n+'/'+N)}<h2>${n===N?'Séance parfaite':n>=N*.7?'Très bonne séance':'Séance terminée'}</h2><p>${k?`À retravailler en priorité : <b>${WEAK[k].t.toLowerCase()}</b>. ${WEAK[k].how[0]}`:'Tout trouvé du premier coup. Les prochains exercices seront un peu plus difficiles.'}</p><p class="pv">Les positions ratées reviendront dans une prochaine séance.</p><div class="acts"><button class="go" data-t="again">Nouvelle séance</button><button data-t="quit">Terminer</button></div></div>`;
  T=null;pump();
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
function exText(x){return['Tu es mon professeur d’échecs. Réponds en français, simplement. Appuie-toi sur les données ci-dessous (Stockfish ou solution vérifiée) et n’invente pas de variante. Notation française (R, D, T, F, C).','',`Position (FEN) : ${x.base}. Je joue les ${x.me==='w'?'Blancs':'Noirs'}.`,`Solution : ${x.steps.map(s=>s.no+' '+s.san).join(' ')}`,`Ce que j’ai déjà compris : ${x.steps.filter(s=>s.mine).map(s=>s.san+' : '+s.text).join(' ')}`,...(x.type==='own'?[`Dans ma partie, j’avais joué ${fr(x.e.g.moves[x.e.i].san)}. ${refute(x.e.g.moves[x.e.i],x.e.g.ev[x.e.i+1][0],x.me).why}`]:[]),'','Ma question : explique-moi l’idée en détail, et comment j’aurais pu la trouver tout seul.'].join('\n')}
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
  ({start:()=>startSession(),again:()=>startSession(),only:()=>startSession(b.dataset.k),set:()=>$('set').showModal(),quit:()=>{T=null;$('train').innerHTML='';drawTrain();pump()},
    hint:()=>hint(x),sol:()=>giveUp(x),retry:()=>{badMove(x);drawEx()},step:()=>{x.view=+b.dataset.i;drawEx()},prev:()=>{x.view--;drawEx()},fwd:()=>{x.view++;drawEx()},free:()=>{openFree(x,x.done?x.base:x.fen);drawEx();$('tboard').scrollIntoView({block:'nearest'})},
    cont:()=>{const m=x.fail.m;openFree(x,m.before);playFree(x,m)},alt:()=>{const m=x.more.alts[b.dataset.i].m,c=new Chess(x.base);openFree(x,x.base);playFree(x,c.move({from:m.from,to:m.to,promotion:m.promotion}));scrollTo({top:0,behavior:'smooth'})},
    undo:()=>undoFree(x),best:()=>bestFree(x),fstep:()=>{x.free.i=+b.dataset.i;x.free.best=null;x.sel=null;drawEx()},back:()=>{x.free=null;x.hl=[];x.sel=null;drawEx()},askex:()=>{const t=exText(x);b.href='https://claude.ai/new?q='+encodeURIComponent(t);try{navigator.clipboard.writeText(t).catch(()=>{})}catch{}},next:()=>{if(T.k===T.list.length-1)return endSession();T.k++;loadEx()},see:()=>showGame(x.e),
    eg:()=>showGame([...profile().L.find(w=>w.k===b.dataset.k).E].sort((a,b)=>b.loss-a.loss)[0]),
    coach:()=>{const t=coachText();b.href='https://claude.ai/new?q='+encodeURIComponent(t);try{navigator.clipboard.writeText(t).catch(()=>{})}catch{}}})[b.dataset.t]?.();
};
