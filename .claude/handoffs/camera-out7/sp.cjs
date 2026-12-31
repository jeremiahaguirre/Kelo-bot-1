// sp.cjs <name> [min s]: the spells of a play
const d=require(process.argv[2].startsWith('/')?process.argv[2]:__dirname+'/tb/'+process.argv[2]+'/sight.json'),m=+(process.argv[3]||0.2);
for(const s of d.spells||[]){ if(s.k!=='jump'&&s.to-s.from<m||s.k==='gone'&&!process.argv[4])continue; const w=s.why;console.log(s.k.padEnd(6),s.from.toFixed(1),s.k==='jump'?`${s.m}u ${s.a}rad`:(s.to-s.from).toFixed(1)+'s',(s.card||'').slice(0,60),JSON.stringify(s.by||''),w?JSON.stringify(w).slice(0,700):'')}
