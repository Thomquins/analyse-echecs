// node src/pieces.js : dessine le jeu de pièces (création originale) dans src/pieces/
const fs=require('fs'),path=require('path');
const pal={w:{f:'#f9f9f9',s:'#4b4a49',d:'#d3d3d3',h:'#fff'},b:{f:'#565453',s:'#282726',d:'#434140',h:'#75726f'}};
// parts : formes dessinées de l'arrière vers l'avant ; sh : ombre, limitée à la forme
const base={d:'M29 76H71Q80 76 80 86V89Q80 91 78 91H22Q20 91 20 89V86Q20 76 29 76Z',sh:'M20 87H80V91H20Z',hl:'M29 79.500H71'};
const ball=(x,y,r)=>({d:`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`,sh:`M${x+r*.35} ${y-r}h${r}v${2*r}h${-r*1.500}q${r} ${-r*.8} ${r*.5} ${-2*r}Z`});
const P={
P:[{d:'M43 53C42 70 24 73 24 89Q24 91 26 91H74Q76 91 76 89C76 73 58 70 57 53Z',sh:'M50 53H58C59 70 76 73 76 91H68C68 76 52 70 50 53Z'},{d:'M41 47H59L64 54Q65 57 62 57H38Q35 57 36 54Z',sh:'M56 47H66V57H53Z'},ball(50,36,13)],
R:[{d:'M35 42H65L70 77H30Z',sh:'M57 42H66L71 77H62Z'},{d:'M27 21Q27 19 29 19H36Q38 19 38 21V26H44V20Q44 18 46 18H54Q56 18 56 20V26H62V21Q62 19 64 19H71Q73 19 73 21L70 39Q69 43 65 43H35Q31 43 30 39Z',sh:'M66 17H75V44H59Q65 38 66 17Z'},base],
B:[{d:'M50 20C34 29 25 43 26 57C26 66 30 72 34 77H66C70 72 74 66 74 57C74 45 69 36 62 29C57 37 55 44 55 53H47C46 42 50 32 56 23Q53 21 50 20Z',sh:'M66 30C71 48 66 64 56 77H80V30Z'},ball(50,15,6.5),base],
N:[{d:'M45 10Q48 12 50 18C69 19 80 34 79 54C78 65 74 71 70 77H33C33 66 42 62 49 55C52 52 53 48 52 45C46 49 40 49 36 51L30 58Q27 60 24 57L19 51Q17 48 20 45C27 38 26 27 38 20Q40 14 45 10Z',sh:'M62 20C70 36 68 60 54 77H82V20Z',eye:[40,31]},base],
Q:[{d:'M18 36L34 57L37 23L50 53L63 23L66 57L82 36L70 77H30Z',sh:'M82 36L70 77H50C62 70 70 55 82 36Z'},ball(17,33,6.5),ball(37,19,6.5),ball(63,19,6.5),ball(83,33,6.5),base],
K:[{d:'M46 9H54V15H60V23H54V33H46V23H40V15H46Z',sh:'M51 23H60V33H51Z'},{d:'M50 33C62 24 87 27 87 47C87 60 75 68 70 77H30C25 68 13 60 13 47C13 27 38 24 50 33ZM43 44C36 36 25 38 25 47C25 54 33 59 43 62ZM57 44V62C67 59 75 54 75 47C75 38 64 36 57 44Z',sh:'M80 28C82 52 66 62 58 77H90V28Z'},base]};
for(const c in pal)for(const k in P){const q=pal[c];let n=0,out='';
  for(const p of P[k]){const id=c+k+n++;
    out+=`<clipPath id="${id}"><path clip-rule="evenodd" d="${p.d}"/></clipPath><path fill="${q.f}" fill-rule="evenodd" d="${p.d}"/><g clip-path="url(#${id})"><path fill="${q.d}" d="${p.sh}"/>${p.hl?`<path stroke="${q.h}" stroke-width="2.500" stroke-linecap="round" d="${p.hl}"/>`:''}</g><path fill="none" stroke="${q.s}" stroke-width="2.800" stroke-linejoin="round" d="${p.d}"/>${p.eye?`<ellipse cx="${p.eye[0]}" cy="${p.eye[1]}" rx="3.600" ry="2.600" transform="rotate(-20 ${p.eye})" fill="${q.s}"/>`:''}`}
  fs.writeFileSync(path.join(__dirname,'pieces',c+k+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${out}</svg>`);
}
