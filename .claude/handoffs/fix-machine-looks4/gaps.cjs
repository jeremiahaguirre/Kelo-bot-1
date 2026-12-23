const path=require('path'),A=require('./attach2.js'),T=A.THREE,MIN=+(process.env.MIN||8);
for(const f of process.argv.slice(2)){const S=A.shapes(A.read(f)),lo=Math.min(...S.map(s=>s.lo[1])),L=A.loose(S,s=>s.lo[1]<=lo+.004),TR=new T.Triangle(),q=new T.Vector3(),pt=new T.Vector3();
 const main=new Set(S);L.forEach(l=>l.S.forEach(s=>main.delete(s)));console.log('##',path.basename(f),S.length,'loose groups',L.length);
 for(const l of L){const mine=new Set(l.S);let best=9,who='';const bdist=(a,b)=>Math.sqrt([0,1,2].reduce((t,k)=>t+Math.max(0,a.lo[k]-b.hi[k],b.lo[k]-a.hi[k])**2,0));const pairs=[];for(const a of mine)for(const b of S)if(!mine.has(b))pairs.push([bdist(a,b),a,b]);pairs.sort((x,y)=>x[0]-y[0]);
  for(const[d0,a,b]of pairs.slice(0,60)){if(d0>=best)break;const go=(X,Y)=>{const tb=Y.T.filter(t=>1);for(const t of tb){TR.a.set(...t[0]);TR.b.set(...t[1]);TR.c.set(...t[2]);for(const u of X.T)for(const c of u){pt.set(...c);TR.closestPointToPoint(pt,q);const d=q.distanceTo(pt);if(d<best){best=d;who=b.name}}}};if(a.T.length*b.T.length<3e5){go(a,b);go(b,a)}}
  if(best*1000>=MIN)console.log('  ',(best*1000).toFixed(0)+'mm',l.name,'x'+l.n,'@'+l.at,'->',who)}}
