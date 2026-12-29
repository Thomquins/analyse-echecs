// node src/build.js : fabrique le site (index.html, app.js, openings.json, engine/, sw.js)
const fs=require('fs'),path=require('path'),d=f=>path.join(__dirname,f),out=f=>path.join(__dirname,'..',f),{Chess}=require('./chess.js');
const R=f=>fs.readFileSync(d(f),'utf8'),key=f=>f.split(' ').slice(0,4).join(' '),book={},pieces={};
const hash=b=>require('crypto').createHash('sha256').update(b).digest('hex').slice(0,10);
const put=(name,data)=>{fs.mkdirSync(path.dirname(out(name)),{recursive:true});fs.writeFileSync(out(name),data);return name+'?v='+hash(data)};
const fill=(t,k,v)=>{if(t.split(k).length!==2)throw Error(k);return t.replace(k,()=>v)};
for(const l of 'abcde')for(const row of R(`openings/${l}.tsv`).trim().split('\n').slice(1)){const [,name,pgn]=row.split('\t'),c=new Chess();c.loadPgn(pgn);const h=c.history({verbose:true});h.forEach((m,i)=>{const k=key(m.after);if(i===h.length-1)book[k]=name;else book[k]??=''})}
for(const f of fs.readdirSync(d('pieces')))pieces[f.slice(0,2)]='data:image/svg+xml;base64,'+fs.readFileSync(d('pieces/'+f)).toString('base64');
const files={book:put('openings.json',JSON.stringify(book)),engine:put('engine/stockfish.js',R('stockfish-18-lite-single.js')),wasm:put('engine/stockfish.wasm',fs.readFileSync(d('stockfish-18-lite-single.wasm')))};
// exercices Lichess (CC0) préparés par src/puzzles.js, un fichier par thème, chargé à la demande
files.pz={};if(fs.existsSync(d('puzzles')))for(const f of fs.readdirSync(d('puzzles')))files.pz[f.replace('.json','')]=put('puzzles/'+f,R('puzzles/'+f));
const app=put('app.js',`const Chess=(()=>{const exports={};${R('chess.js').replace(/\/\/# sourceMappingURL.*/,'')}\n;return exports.Chess})();\nconst FILES=${JSON.stringify(files)},PIECES=${JSON.stringify(pieces)};\n${fill(fill(R('app.js'),'/*EXPLAIN*/',R('explain.js')),'/*TRAIN*/',R('train.js'))}`);
put('index.html',fill(fill(R('template.html'),'/*APPJS*/',app),'/*BOOKJS*/',files.book));
put('sw.js',fill(R('sw.js'),'/*LIST*/',JSON.stringify(['./',app,files.book,files.engine,files.wasm,...Object.values(files.pz)])));
for(const f of ['index.html','app.js','openings.json','engine/stockfish.js','engine/stockfish.wasm','sw.js'])console.log(f,Math.round(fs.statSync(out(f)).size/1024)+' Ko, gzip',Math.round(require('zlib').gzipSync(fs.readFileSync(out(f))).length/1024)+' Ko');
