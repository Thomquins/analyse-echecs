/* ========== Le prof : explique un coup à partir de ce qui se passe vraiment sur l'échiquier ========== */
const LE={p:'le pion',n:'le cavalier',b:'le fou',r:'la tour',q:'la dame',k:'le roi'},UN={p:'un pion',n:'un cavalier',b:'un fou',r:'une tour',q:'une dame'};
const fem=t=>t==='q'||t==='r',at=(t,s)=>`${LE[t]} en ${s}`,et=L=>L.length<2?L[0]||'':L.slice(0,-1).join(', ')+' et '+L.at(-1);
const flipTurn=f=>{const p=f.split(' ');p[1]=p[1]==='w'?'b':'w';p[3]='-';return p.join(' ')};
const DIR={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};DIR.q=[...DIR.b,...DIR.r];
/* Deux pièces adverses alignées devant une pièce à longue portée */
function aligned(c,sq){
  const p=c.get(sq),out=[];if(!DIR[p.type])return out;
  for(const[dx,dy]of DIR[p.type]){let x=sq.charCodeAt(0)-97,y=+sq[1]-1,first=null;
    for(;;){x+=dx;y+=dy;if(x<0||y<0||x>7||y>7)break;const s='abcdefgh'[x]+(y+1),q=c.get(s);if(!q)continue;if(q.color===p.color)break;if(first){out.push([first,{s,t:q.type}]);break}first={s,t:q.type}}}
  return out;
}
const mates=fen=>{const c=new Chess(fen);if(c.inCheck())return[];return c.moves().filter(m=>m.endsWith('#')).map(m=>{const x=c.move(m);c.undo();return x})};
/* Pièces du camp col que l'adversaire gagnerait s'il avait le trait */
function hanging(fen,col){const f=turn(fen)===col?flipTurn(fen):fen;const c=new Chess(f),op=col==='w'?'b':'w';return c.board().flat().filter(q=>q&&q.color===col&&q.type!=='k'&&c.attackers(q.square,op).length&&exchange(c,q.square)>=(q.type==='p'?1:2))}
/* Faits constatés pour un coup : [clé, phrase], du plus important au moins important */
function facts(fen,u){
  const c0=new Chess(fen),chk0=c0.inCheck(),only=()=>new Chess(fen).moves().length===1,m=play(fen,u),a=m.after,c=new Chess(a),F=[],me=m.color,op=me==='w'?'b':'w',pt=m.promotion||m.piece,sq=m.to;
  const add=(k,t,w)=>F.push([k,t,w||0]);
  if(c.isCheckmate()){add('mat',`c’est mat : le roi en ${kingSq(c,op)} est attaqué, et il ne peut ni fuir, ni se protéger, ni prendre l’attaquant`);return{m,F,only}}
  if(c.isStalemate()){add('nulle','c’est pat, donc partie nulle');return{m,F,only}}
  const lose=exchange(c,sq),gain=VAL[m.captured]||0,rec=c.attackers(sq,op).length;
  if(m.captured){
    if(!lose)add('prise',`prend ${at(m.captured,sq)}${rec?', et reprendre coûterait trop cher à l’adversaire':', que plus rien ne défend'}`,gain>2?96:0);
    else if(gain>lose)add('echange',`échange ${UN[m.piece]} contre ${UN[m.captured]} : c’est rentable`);
    else if(gain===lose)add('echange',`échange ${UN[m.piece]} contre ${UN[m.captured]}, à valeur égale`);
    else add('sacrifice',`prend ${at(m.captured,sq)} en sacrifiant ${LE[m.piece]}`);
  }else if(lose>=2)add('sacrifice',`offre ${LE[pt]} en ${sq}`);
  if(m.promotion)add('promotion','transforme le pion en dame');
  if(c.inCheck()){const dir=c.attackers(kingSq(c,op),me).includes(sq);add('echec',dir?'donne échec, ce qui oblige l’adversaire à répondre tout de suite':'donne un échec à la découverte (une autre pièce, libérée par ce coup, attaque le roi)')}
  /* cibles attaquées par la pièce jouée */
  const T=[];for(const q of c.board().flat())if(q&&q.color===op&&c.attackers(q.square,me).includes(sq)&&(q.type==='k'||VAL[q.type]>VAL[pt]||q.type!=='p'&&!c.attackers(q.square,op).length))T.push(q);
  if(T.length>1&&!lose)add('fourchette',`attaque en même temps ${et(T.map(q=>at(q.type,q.square)))} : l’adversaire ne peut pas tout sauver`);
  else if(T.length===1&&T[0].type!=='k'&&!lose)add('menace',`attaque ${at(T[0].type,T[0].square)}${c.attackers(T[0].square,op).length?'':`, qui n’est pas défendu${fem(T[0].type)?'e':''}`}`);
  if(!lose)for(const[x,y]of aligned(c,sq)){
    const back=c.attackers(sq,op).includes(x.s);
    if(y.t==='k'&&x.t!=='p'){add('clouage',`cloue ${at(x.t,x.s)} contre son roi : cette pièce n’a pas le droit de quitter la ligne`);break}
    if(!back&&VAL[y.t]>VAL[x.t]&&VAL[y.t]>VAL[pt]&&x.t!=='p'){add('clouage',`cloue ${at(x.t,x.s)} : si cette pièce s’en va, ${at(y.t,y.s)} est perdu${fem(y.t)?'e':''}`);break}
    if((x.t==='k'||x.t==='q')&&VAL[y.t]>=3&&VAL[x.t]>VAL[pt]){add('enfilade',`attaque ${at(x.t,x.s)}, et quand cette pièce s’écarte, ${at(y.t,y.s)} derrière tombe`);break}}
  if(!chk0)for(const q of c.board().flat())if(q&&q.color===op&&VAL[q.type]>=3&&q.type!=='k'){
    const nw=c.attackers(q.square,me).filter(s=>s!==sq&&!c0.attackers(q.square,me).includes(s)&&(VAL[c.get(s).type]<VAL[q.type]||!c.attackers(q.square,op).length||c.inCheck()&&VAL[c.get(s).type]===VAL[q.type]&&q.type==='q'));if(nw.length){add('decouverte',`ouvre la ligne ${c.get(nw[0]).type==='r'||c.get(nw[0]).type==='q'?'de':'du'} ${LE[c.get(nw[0]).type].replace(/^le /,'')} en ${nw[0]}, qui attaque maintenant ${at(q.type,q.square)}`);break}}
  /* défense */
  if(chk0)add('parade',m.piece==='k'?'sort le roi de l’échec':m.captured?'supprime ainsi la pièce qui donnait échec':'bloque l’échec');
  else{
    const h0=hanging(fen,me).filter(q=>q.type!=='p'),h1=h0.length?hanging(a,me).map(q=>q.square):[];
    const own=h0.find(q=>q.square===m.from);if(own&&own.type!=='p'&&!lose&&!m.captured)add('sauve',`met ${LE[own.type]} à l’abri : cette pièce était attaquée en ${m.from}`);
    const sv=h0.filter(q=>q.square!==m.from&&!h1.includes(q.square));if(sv.length)add('sauve',`${m.captured?'supprime la menace sur':'protège'} ${et(sv.map(q=>at(q.type,q.square)))}${m.captured?'':`, qui ${sv.length>1?'étaient menacés':fem(sv[0].type)?'était menacée':'était menacé'}`}`);
    const before=mates(flipTurn(fen));if(before.length&&!c.moves().some(s=>s.endsWith('#')))add('paremat',`empêche ${fr(before[0].san)}, qui faisait mat`);
  }
  if(!c.inCheck()){const t=mates(flipTurn(a)).filter(x=>!lose||x.from!==sq);if(t.length)add('menacemat',`menace ${fr(t[0].san)} au coup suivant`)}
  if(/[kq]/.test(m.flags))add('roque','met le roi à l’abri et fait entrer la tour en jeu');
  if(m.piece==='p'&&!m.promotion&&!lose&&passed(c,sq,me)){const left=me==='w'?8-sq[1]:sq[1]-1;if(left<=3)add('passe',`avance un pion passé, qu’aucun pion adverse ne peut arrêter, à ${left} case${left>1?'s':''} de devenir une dame`)}
  if(m.piece!=='p'&&!lose){const fr1=op==='w'?-1:1,ps=sq[0]+(+sq[1]+fr1),q=c.get(ps);if(q&&q.type==='p'&&q.color===op&&passed(c,ps,op)&&(op==='w'?+ps[1]>=5:+ps[1]<=4))add('bloque',`se met devant le pion passé en ${ps} et l’empêche d’avancer`)
    else{const go=c0.board().flat().find(q=>q&&q.type==='p'&&q.color===op&&passed(c0,q.square,op)&&(op==='w'?+q.square[1]>=6:+q.square[1]<=3)&&!c0.attackers(q.square[0]+(op==='w'?8:1),me).filter(z=>c0.get(z).type!=='p').length&&c.attackers(q.square[0]+(op==='w'?8:1),me).length);if(go)add('bloque',`surveille la case ${go.square[0]+(op==='w'?8:1)}, où le pion adverse en ${go.square} veut devenir une dame`)}}
  if(m.piece==='p'&&lose===1&&!m.captured)for(const v of c.attackers(sq,op).filter(z=>c.get(z).type==='p').flatMap(z=>c.moves({square:z,verbose:true})))if(v.to===sq){const d=new Chess(v.after),o=d.board().flat().find(q=>q&&q.type==='p'&&q.color===me&&(me==='w'?+q.square[1]>=3:+q.square[1]<=6)&&passed(d,q.square,me)&&!passed(c0,q.square,me));if(o){add('percee',`offre un pion pour écarter celui de l’adversaire : s’il le prend, ton pion en ${o.square} n’a plus aucun pion devant lui et file vers la dame`);break}}
  const no=+fen.split(' ')[5],few=fen.split(' ')[0].replace(/[^qrbnQRBN]/g,'').length;
  if(!F.length){
    if('nb'.includes(m.piece)&&m.from[1]===(me==='w'?'1':'8')&&no<=15)add('developpe',`développe ${LE[m.piece]}${['d4','e4','d5','e5'].some(z=>z===sq||c.attackers(z,me).includes(sq))?' et renforce le contrôle du centre':' et le met au travail'}`);
    else if(m.piece==='k'&&few<=4)add('roi',kingPlan(c,m,op));
    else if(m.piece==='p'&&few<=4)add('pion','gagne de l’espace avec un pion');
    else if(m.piece==='p'&&/[de][45]/.test(sq)&&no<=15)add('centre','prend de la place au centre');
    else if(m.piece==='r'&&!c.board().flat().some(q=>q&&q.type==='p'&&q.color===me&&q.square[0]===sq[0]))add('colonne','place la tour sur une colonne sans pion à toi pour la gêner'.replace(' sans pion à toi pour la gêner',' ouverte, où rien de son camp ne la gêne'));
  }
  return{m,F,only};
}
/* Pion passé : aucun pion adverse devant lui ni sur les colonnes voisines */
function passed(c,sq,col){const x=sq.charCodeAt(0),y=+sq[1];return !c.board().flat().some(q=>q&&q.type==='p'&&q.color!==col&&Math.abs(q.square.charCodeAt(0)-x)<2&&(col==='w'?+q.square[1]>y:+q.square[1]<y))}
/* But d'un coup de roi en finale */
function kingPlan(c,m,op){
  const D=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(a[1]-b[1])),k=kingSq(c,op),dx=Math.abs(k.charCodeAt(0)-m.to.charCodeAt(0)),dy=Math.abs(k[1]-m.to[1]);
  if(dx+dy===2&&dx!==1)return'met le roi juste en face du roi adverse et lui barre la route (l’opposition)';
  const P=c.board().flat().filter(q=>q&&q.type==='p'&&D(q.square,m.to)<D(q.square,m.from)).sort((a,b)=>D(a.square,m.to)-D(b.square,m.to))[0];
  return P?P.color===op?`approche le roi du pion en ${P.square} pour aller l’attaquer`:`rapproche le roi du pion en ${P.square} pour le soutenir`:'replace le roi, qui est une pièce forte en finale';
}
/* Un coup adverse se raconte du point de vue de l'élève */
const toYou=t=>t.replace('ce qui oblige l’adversaire à répondre','ce qui t’oblige à répondre').replace('l’adversaire ne peut pas tout sauver','tu ne peux pas tout sauver').replace('coûterait trop cher à l’adversaire','te coûterait trop cher').replace('aucun pion adverse ne peut arrêter','aucun de tes pions ne peut arrêter').replace('le pion adverse en','ton pion en').replace(' en sacrifiant ',', mais y laisse ').replace('celui de l’adversaire','le tien').replace('du roi adverse','de ton roi').replace('contre son roi','contre ton roi').replace(/^offre /,'donne ');
const kingSq=(c,col)=>c.board().flat().find(q=>q&&q.type==='k'&&q.color===col).square;
const ORDER=['mat','fourchette','clouage','enfilade','decouverte','sacrifice','prise','promotion','paremat','menacemat','percee','passe','bloque','sauve','parade','echec','echange','menace','roque'];
const rank=f=>(ORDER.indexOf(f[0])+99)%99-(f[2]||0),mainFact=F=>[...F].sort((a,b)=>rank(a)-rank(b))[0];
/* Ce qu'il faut repérer la prochaine fois, selon l'idée du coup */
const LESSON={percee:'En finale de pions, donner un pion peut en libérer un autre. Compte alors : arrive-t-il à la dame avant que le roi adverse le rattrape ?',passe:'En finale, compte les cases : si ton pion arrive avant le leur, ou avant leur roi, pousse-le sans perdre un coup.',bloque:'Un pion passé adverse se surveille en premier : place une pièce devant lui ou contrôle sa case d’arrivée avant qu’il soit trop loin.',roi:'En finale, il reste peu de pièces pour attaquer ton roi : avance-le vers les pions et le centre.',colonne:'Une tour a besoin d’espace : place-la sur une colonne sans pions.',developpe:'Au début, sors une nouvelle pièce à chaque coup avant de lancer une attaque.',centre:'Au début, un pion au centre ouvre la route à tes pièces.',mat:'Quand le roi adverse a peu de cases, passe en revue tous tes échecs. Pour chacun, compte ses cases de fuite : à zéro, c’est mat.',fourchette:'Quand deux pièces adverses non défendues ou plus fortes sont proches, cherche la case d’où une seule de tes pièces les touche toutes les deux.',clouage:'Dès que deux pièces adverses sont sur la même ligne ou diagonale, demande-toi si un fou, une tour ou la dame peut s’y placer.',enfilade:'Repère le roi ou la dame adverses avec une pièce juste derrière sur la même ligne.',decouverte:'Quand ta pièce bloque ta propre tour, ton fou ou ta dame, cherche un départ avec menace : tu fais deux choses en un coup.',sacrifice:'Un sacrifice n’est bon que si la suite est forcée. Vérifie que chaque coup après lui est un échec, une prise ou une menace directe.',prise:'Avant tout plan, vérifie si une pièce adverse est gratuite : compte ses défenseurs, puis tes attaquants.',promotion:'Un pion proche de la dernière rangée vaut presque une dame : calcule toujours sa course en premier.',paremat:'Avant ton propre plan, demande-toi : « S’il rejouait tout de suite, que ferait-il ? » Ici, il faisait mat.',menacemat:'Une menace de mat force l’adversaire à réagir : c’est un bon moyen de gagner du temps.',sauve:'Après chaque coup adverse, cherche d’abord ce qu’il attaque. Sauve ta pièce, si possible en créant une menace.',parade:'Face à un échec, compare les trois réponses : prendre l’attaquant, bloquer, bouger le roi. La première est souvent la meilleure.',echec:'Un échec limite les réponses de l’adversaire : c’est le premier type de coup à examiner.',echange:'Avant d’échanger, compte la valeur de ce que tu donnes et de ce que tu prends jusqu’à la fin de la série.',menace:'Attaquer une pièce non défendue oblige l’adversaire à la sauver et te laisse l’initiative.',roque:'Roquer tôt règle deux problèmes en un coup : le roi est à l’abri et la tour entre en jeu.'};
/* Question pour guider sans donner la réponse */
const GUIDE={percee:'Un de tes pions est bloqué par un seul pion adverse. Comment le forcer à s’écarter ?',passe:'Un de tes pions n’a plus de pion adverse devant lui. Que peut-il faire ?',bloque:'Un pion adverse file vers la promotion. Comment l’arrêter ?',roi:'En finale, ton roi est une vraie pièce. Où serait-il le plus utile ?',colonne:'Ta tour manque d’espace. Quelle colonne est libre ?',developpe:'Quelle pièce dort encore sur sa case de départ ?',centre:'Qui contrôle le centre ? Quel pion peut t’y aider ?',mat:'Le roi adverse a très peu de cases de fuite. Quel échec les lui enlève toutes ?',fourchette:'Une de tes pièces peut attaquer deux cibles en même temps. Lesquelles sont à portée ?',clouage:'Deux pièces adverses sont alignées. Quelle pièce à toi peut en profiter ?',enfilade:'Une pièce importante de l’adversaire en cache une autre. Sur quelle ligne ?',decouverte:'Une de tes pièces en bloque une autre. Que se passe-t-il si elle s’écarte avec une menace ?',sacrifice:'Le bon coup donne du matériel. Quel coup forçant ouvre la position adverse ?',prise:'Une pièce adverse est mal défendue. Laquelle ?',promotion:'Un de tes pions est tout près du but.',paremat:'Attention : que jouerait l’adversaire s’il avait le trait ? Il menace mat.',menacemat:'Quel coup crée une menace que l’adversaire est obligé de parer ?',sauve:'Une de tes pièces est attaquée. Laquelle, et où est-elle en sécurité ?',parade:'Ton roi est en échec. Peux-tu prendre l’attaquant ?',echec:'Commence par regarder tous tes échecs.',echange:'Regarde les échanges possibles et compte ce que chacun rapporte.',menace:'Une pièce adverse n’est pas à l’aise. Comment l’attaquer ?',roque:'Ton roi est-il vraiment en sécurité au centre ?'};
const CAP=s=>s[0].toUpperCase()+s.slice(1);
const material=(fen,me)=>new Chess(fen).board().flat().reduce((s,q)=>q&&q.type!=='k'?s+(q.color===me?1:-1)*VAL[q.type]:s,0);
/* Déroule une suite de coups en la commentant */
function lesson(fen,ucis,me){
  const L=[];let f=fen;
  for(const u of ucis){let r;try{r=facts(f,u)}catch{break}
    const mineMove=r.m.color===me,prev=L.at(-1);let P=r.F;
    if(prev&&r.m.captured&&prev.m.captured&&prev.m.to===r.m.to)P=[['reprise',`reprend en ${r.m.to}`,97],...P.filter(x=>!['prise','echange','sacrifice'].includes(x[0]))];
    const pick=[mainFact(P),...P].filter((x,i,A)=>x&&A.indexOf(x)===i).slice(0,mineMove?2:1).map(x=>mineMove?x[1]:toYou(x[1]));
    let text=pick.length?pick.map(t=>CAP(t)+'.').join(' '):mineMove?'Un coup de préparation, sans menace immédiate.':'La meilleure défense selon le moteur.';
    if(!mineMove&&r.only())text='Le seul coup possible.';
    L.push({pick,m:r.m,san:fr(r.m.san),no:f.split(' ')[5]+(r.m.color==='w'?'.':'…'),mine:mineMove,text,F:r.F,fen:r.m.after});f=r.m.after;
  }
  return L;
}
/* Bilan matériel honnête : on retire ce que l'adversaire peut encore reprendre */
function balance(fen0,L,me){
  if(!L.length)return{d:0};const e=L.at(-1);if(e.F[0]?.[0]==='mat')return{mat:e.mine};
  let v=material(e.fen,me)-material(fen0,me);if(e.m.captured){const x=exchange(e.fen,e.m.to);v+=e.mine?-x:x}return{d:v};
}
const worth=n=>n>=8?'une dame':n>=5?'une tour':n>=3?'une pièce':n===2?'deux pions':'un pion';
function verdict(fen0,L,me,sol){
  const b=balance(fen0,L,me);
  if(sol&&b.d<0){const t=`Tu donnes l’équivalent d’${worth(-b.d)}`.replace('d’deux','de deux');return L.some(s=>s.F.some(f=>f[0]==='passe'&&s.mine))?t+', mais ton pion passé devient très dangereux.':L.at(-1).mine&&L.at(-1).F.some(f=>['clouage','enfilade','fourchette','menacemat','decouverte'].includes(f[0]))?t+', mais la menace du dernier coup vaut davantage.':t+', mais c’est le meilleur choix selon l’analyse.'}
  if(b.mat===true)return'Résultat : échec et mat.';if(b.mat===false)return'Résultat : tu te fais mater.';
  return b.d>0?`Résultat : tu gagnes l’équivalent d’${worth(b.d)}.`.replace('d’deux','de deux'):b.d<0?`Résultat : tu perds l’équivalent d’${worth(-b.d)}.`.replace('d’deux','de deux'):'';
}
function keyIdea(L){const M=L.filter(s=>s.mine),a=mainFact(M[0]?.F||[])?.[0];if(!['echec','sacrifice','echange','parade',undefined].includes(a))return a;
  if(M.at(-1)?.F[0]?.[0]==='mat')return a==='sacrifice'?a:'mat';for(const s of M.slice(1)){const k=mainFact(s.F)?.[0];if(['fourchette','clouage','enfilade','decouverte','prise','promotion'].includes(k))return k}return a}
/* Le problème posé par la position que le mauvais coup n'a pas réglé */
function ignored(fen,bestU,m){let B;try{B=facts(fen,bestU).F}catch{return''}
  const done=facts(fen,toUci(m)).F.map(x=>x[0]);
  if(B.some(x=>x[0]==='paremat')&&!done.includes('paremat'))return'Tu laisses la menace de mat adverse en place. ';
  const g=hanging(fen,m.color).filter(q=>q.type!=='p'),still=hanging(m.after,m.color).filter(q=>g.some(z=>z.square===q.square));
  return still.length?`${CAP(at(still[0].type,still[0].square))} était déjà en danger, et ton coup ne règle pas le problème. `:''}
