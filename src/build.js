// node src/build.js : assemble tout dans un seul fichier index.html
const fs=require('fs'),path=require('path'),d=f=>path.join(__dirname,f),{Chess}=require('./chess.js');
const R=f=>fs.readFileSync(d(f),'utf8'),key=f=>f.split(' ').slice(0,4).join(' '),book={},pieces={};
for(const l of 'abcde')for(const row of R(`openings/${l}.tsv`).trim().split('\n').slice(1)){const [eco,name,pgn]=row.split('\t'),c=new Chess();c.loadPgn(pgn);const h=c.history({verbose:true});h.forEach((m,i)=>{const k=key(m.after);if(i===h.length-1)book[k]=name;else book[k]??=''})}
for(const f of fs.readdirSync(d('pieces')))pieces[f.slice(0,2)]='data:image/svg+xml;base64,'+fs.readFileSync(d('pieces/'+f)).toString('base64');
let t=R('template.html');const put=(k,v)=>{if(t.split(k).length!==2)throw k;t=t.replace(k,()=>v)};
put('/*APP*/',R('app.js'));put('/*BOOK*/',JSON.stringify(book));put('/*PIECES*/',JSON.stringify(pieces));put('/*CHESS*/',R('chess.js').replace(/\/\/# sourceMappingURL.*/,''));
put('/*ENGINE*/',R('stockfish-18-lite-single.js'));put('/*WASM*/',fs.readFileSync(d('stockfish-18-lite-single.wasm')).toString('base64'));
fs.writeFileSync(d('../index.html'),t);console.log('index.html',(t.length/1e6).toFixed(1)+' Mo');
