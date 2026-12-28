// node scripts/all-jobs-diff.cjs <out>/results.json : the rows of an all-jobs.cjs run (--main, --touch 1) that differ between the two builds, as a markdown table
const R=JSON.parse(require("fs").readFileSync(process.argv[2]));const ok=q => q && !/^(false|still at it|turned-back|machine out of reach|failed|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)/.test(q.r) && !(q.r[0] === '{' && !/"ok":true/.test(q.r))   // (as all-jobs.cjs judges it)

const n=x=>x==null?'':x;const f=q=>(String(q.r).startsWith('{')?'"'+(JSON.parse((String(q.r).match(/"label":("[^"]*")/)||[0,'""'])[1])||'still at it')+'"':String(q.r).slice(0,60)).replace(/\|/g,'/');
let same=0,both=0;const rows=[];for(const k in R){const b=R[k].build,m=R[k].main;if(!b||!m||/^PAGE/.test(b.r)||/^PAGE/.test(m.r))continue;const tb=b.touch||{},tm=m.touch||{};
const A=b.alone&&m.alone;let c='';if(ok(m)&&!ok(b))c='LOST';else if(ok(b)&&!ok(m))c='won';else if(ok(b)&&b.s>20&&b.s>1.3*m.s)c='SLOWER';else if(ok(b)&&m.s>20&&m.s>1.3*b.s)c='faster';
const h=(tb.he||0)-(tm.he||0),v=(tb.veh||0)-(tm.veh||0);if(h>1)c+=' he more';if(h<-1)c+=' he less';if(v>1)c+=' veh more';if(v<-1)c+=' veh less';
if(!ok(b)&&!ok(m))both++;if(!c){same++;continue}rows.push(`| ${k} | ${c.trim()}${A?'':' (group only)'} | ${b.s} / ${m.s} | ${n(tb.he)} / ${n(tm.he)} | ${n(tb.veh)} / ${n(tm.veh)} | ${ok(b)?'':f(b)}${ok(b)&&ok(m)?'':' / '}${ok(m)?'':f(m)} |`)}
console.log(`${Object.keys(R).length} jobs, ${same} alike, ${both} fail on both.\n\n| job | what | seconds ours / live | he touches s | vehicles touch s | answer when not true, ours / live |\n|---|---|---|---|---|---|\n`+rows.sort().join('\n'))
