const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  const spot = arg.at");
const mod=src.slice(0,i)+`
  const ll=state.vehicles.find(v=>v.kind==='lowloader'); window.__cut=20000;
  window.__cut=20000; await step('poses', async()=>{ const out=[], cm=vehicleMeshes[ex.id], gl=parkBody(ex,cm).len/2+0.8*HV_U, bay=homeBayFor(ll), hw=llHighWith(ll,ex);
    const from={x:bay.x,z:bay.z,h:(bay.rotY||0)+Math.PI/2,straight:true}, home={x:bay.x-36,z:bay.z,h:Math.PI/2}, via=[{x:-90,z:-190},{x:62,z:-190}];
    Object.assign(ex,{x:20,z:-150}); renderVehicles3D(); await wait(800); worldObstacles.push({x:arg.tip[0],z:arg.tip[1],r:arg.tip[2]});
    const la=laExpansionOn();
    for (const [X,z] of arg.c) for (const q of llUnloadPoses(ll,{x:X,z},gl,LL_TRANSPORT_HEADS,LL_SHORT_RUN,true,ex)) { const f={x:q.d.x,z:q.d.z,h:q.h+Math.PI/2,straight:true}, to={x:q.w.x,z:q.w.z,h:q.h+Math.PI/2}; let o='';
        for (const m of [0,0.4]) { const w=await articInSlices(articWayJob(ll,LL_ARTIC,f,home,[home],articRoom(ll,f,[home],LL_ROUND+m,llHighEmpty(ll)),undefined,LL_WAY_LOOKS));
        const v=await articInSlices(articWayJob(ll,LL_ARTIC,from,to,[to],articRoom(ll,from,[to],LL_ROUND+m,hw),undefined,LL_WAY_LOOKS)); o+=' '+(v.length?'IN'+v.dense.length:'noin')+(w.length?' OUT'+w.dense.length:' nohome'); }
        out.push([X,z,q.h.toFixed(2)].join()+o); }
    const D=[]; for (let z=-20;z>=-36;z-=4) { let r=''; for (let X=-54;X<=106;X+=4) r+=canDigAt(X,z)?(digRigShut(X,z)?'o':'Y'):'.'; D.push(z+' '+r); } out.push(...D); return out.join(' ;; '); },3000000);
}`;
const p=(tip,...c)=>({...x.dirt,play:{toString:()=>mod},arg:{tip,c},game:5000});
const T=[101,-81,5];module.exports={k1:p(T,[-3.7,-62],[-48,-31]),k2:p(T,[72,-35],[88,-35.5],[72,-53]),k3:p(T,[62,-62],[94,-46],[96,-46],[60,-70])};