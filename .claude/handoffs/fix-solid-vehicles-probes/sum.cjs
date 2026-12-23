const fs=require('fs'),S='/tmp/claude-0/s/239982317338/scratchpad/r/';const [A,B]=process.argv.slice(2);let T={};
const get=(t,p)=>{try{return JSON.parse(fs.readFileSync(S+t+'/'+p+'.json'))[0]}catch(e){return null}};
const parts=[...new Set([A,B].flatMap(t=>{try{return fs.readdirSync(S+t).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5))}catch(e){return[]}}))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
for(const p of parts){const r=[get(A,p),get(B,p)];const n=Math.max(...r.map(q=>q?q.log.length:0));
 const inn=q=>q?q.hits.filter(h=>!/^(seated|lying|boarding|on stairs)/.test(h.how)):[];const sec=l=>l.reduce((a,h)=>a+h.s,0);
 console.log(p,r.map((q,i)=>q?`${i?'here':'main'} veh ${sec(inn(q).filter(h=>h.vehicle)).toFixed(1)}s he ${sec(inn(q).filter(h=>!h.vehicle)).toFixed(1)}s err ${q.errors.length}${q.done?'':' CUT'}${q.fail?' FAIL '+q.fail:''}`:'-').join(' | '));
 for(let i=0;i<n;i++){const c=r.map(q=>{const l=q&&q.log[i];if(!l)return'-';l.end=String(l.end);const ok=/^(true|\[?true|towed\b)/.test(l.end)&&!/^false/.test(l.end);const m=(l.end.match(/\{(\d+) m\}/)||[])[1];return `${ok?'ok ':'NO '}${l.end.split(' ')[0].slice(0,14)} ${l.s}s ${m||'?'}m`});
  const l=(r[1]||r[0]).log[i]||r[0].log[i];const ok=c.map(x=>x.startsWith('ok'));c.forEach((x,k)=>{const t=T[k]=T[k]||{ok:0,n:0,v:0,h:0};if(x!=='-'){t.n++;if(ok[k])t.ok++}});
  const m=c.map(x=>+(x.match(/ (\d+)m/)||[])[1]);console.log(`   ${ok[0]&&!ok[1]?'WORSE ':ok[0]&&ok[1]&&m[1]>m[0]*1.1+2?'LONGER':'      '} ${l.what.slice(0,50).padEnd(50)} ${c[0].padEnd(28)} | ${c[1]}`)}
 r.forEach((q,k)=>{const t=T[k]=T[k]||{ok:0,n:0,v:0,h:0};t.v+=sec(inn(q).filter(h=>h.vehicle));t.h+=sec(inn(q).filter(h=>!h.vehicle))})}
for(const k in T)console.log(k==0?'main':'here',`${T[k].ok} of ${T[k].n} finished, vehicles ${T[k].v.toFixed(1)} s, he ${T[k].h.toFixed(1)} s in things`);
