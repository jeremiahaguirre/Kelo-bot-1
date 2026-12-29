(async()=>{ const out=[]; state.isPracticing=true; scheduleReturnHome=()=>{};
 let W=[]; const keepW=()=>{const m=W.filter(o=>!worldObstacles.includes(o)); if(m.length)worldObstacles=worldObstacles.concat(m);}; { const f=drvWayAsk; drvWayAsk=function(...a){keepW();return f.apply(this,a);}; }
 const wall=a=>{for(const [x,z,hw,hd] of a) W.push(obstacleBox(x,z,hw,hd,{building:'bar'}));}, open=()=>{worldObstacles=worldObstacles.filter(o=>!W.includes(o));W=[];};
 const len=w=>w?Math.round(w.reduce((s,q,i)=>s+(i?Math.hypot(q.x-w[i-1].x,q.z-w[i-1].z):0),0))+'/'+w.length:String(w);
 // every kind, every pair of far places, nothing in the way: is a road changed or shut?
 const P=[[-121,-100],[-150,-100],[-64,-140],[100,-22],[-60,-150],[-100,-95],[180,-95],[-110,-150]]; let n=0,bad=[]; const dc=drvRoadClear; let bent=0,none=0; const where={}; drvRoadClear=function(p,me){ const r=dc(p,me); n++; if(r!==p){ if(r)bent++; else none++; const l=drvLog.slice(-4).filter(q=>/road-(round|shut)/.test(JSON.stringify(q))).map(q=>JSON.stringify(q).slice(0,90)).pop(); const k=me.kind+(r?' round ':' SHUT ')+(l||''); where[k]=(where[k]||0)+1; } return r; };
 for(const v of state.vehicles.filter(v=>['pickup','truck','lowloader','bike','mixer','paver'].includes(v.kind))) for(const a of P) for(const b of P) if(a!==b){ const w=await drvPlanFor({...v,x:a[0],z:a[1],rotY:0},{x:b[0],z:b[1]},{grid:true}); if(!w)bad.push(v.kind+' '+a+'>'+b); }
 out.push('roads looked at '+n+' bent '+bent+' shut '+none+' no way '+bad.length+' '+bad.slice(0,12).join(' | ')); Object.entries(where).slice(0,20).forEach(q=>out.push(q.join(' x')));
 const ex=state.vehicles.find(v=>v.kind==='lowloader'), pk=state.vehicles.find(v=>v.kind==='pickup');
 for(const v of [ex,pk]){ const q={...v,x:-64,z:-140,rotY:0}, T={x:-121,z:-100}; out.push(v.kind+' free '+len(await drvPlanFor(q,T,{grid:true}))); wall([[-155,-100,.6,34],[-87,-100,.6,34],[-121,-134,34,.6],[-121,-66,34,.6]]); out.push(' ring '+len(await drvPlanFor(q,T,{grid:true}))); open(); wall([[-106,-149,2,2]]); out.push(' a block on the road '+len(await drvPlanFor(q,T,{grid:true}))); open(); }
 return out.join('\n'); })()
