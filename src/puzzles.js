// curl -s https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -dc | node src/puzzles.js
// Choisit des exercices de la base Lichess (CC0) : par thème, 30 par tranche de 100 points, les plus joués et appréciés.
const fs=require('fs'),path=require('path'),TH=['hangingPiece','defensiveMove','trappedPiece','fork','mateIn1','mateIn2','backRankMate','pin','skewer','discoveredAttack','opening','pawnEndgame','rookEndgame'];
const N=30,B={};let n=0,col;
require('readline').createInterface({input:process.stdin}).on('line',l=>{
  const c=l.split(',');if(!col){col=Object.fromEntries(c.map((x,i)=>[x,i]));return}n++;
  const r=+c[col.Rating],pop=+c[col.Popularity],pl=+c[col.NbPlays];
  if(r<400||r>=2300||+c[col.RatingDeviation]>95||pop<88||pl<500)return;
  const mv=c[col.Moves].split(' ');if(mv.length>6||mv.some(m=>m[4]&&m[4]!=='q'))return;
  const s=pl*(pop/100)**6,T=c[col.Themes].split(' ');
  for(const t of TH)if(T.includes(t)){const b=(B[t]??={})[Math.floor(r/100)]??=[];
    if(b.length<N||s>b[N-1].s){b.push({s,p:[c[col.PuzzleId],c[col.FEN],c[col.Moves],r]});b.sort((x,y)=>y.s-x.s);b.length=Math.min(N,b.length)}}
}).on('close',()=>{
  const d=path.join(__dirname,'puzzles');fs.mkdirSync(d,{recursive:true});console.log(n,'exercices lus');
  for(const t of TH){const L=Object.values(B[t]||{}).flat().map(x=>x.p).sort((a,b)=>a[3]-b[3]);fs.writeFileSync(path.join(d,t+'.json'),'[\n'+L.map(p=>JSON.stringify(p)).join(',\n')+'\n]\n');console.log(t,L.length,L[0]?.[3],'à',L.at(-1)?.[3])}
});
