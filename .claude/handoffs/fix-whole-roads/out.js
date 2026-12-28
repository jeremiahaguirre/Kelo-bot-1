(async()=>{ const K=k=>state.vehicles.find(q=>q.kind===k), v=K('paver'), ll=K('lowloader'), out=[]; const cm=vehicleMeshes[v.id], gl=parkBody(v,cm).len/2+0.8*HV_U; const bay=homeBayFor(ll),a=bay.rotY||0,goal={x:bay.x-Math.cos(a)*LL_RUN_IN,z:bay.z+Math.sin(a)*LL_RUN_IN,h:a+Math.PI/2};
await llLookOver({x:120,z:-22});
for (const [x,z] of [[100,-22],[131.7,-21.8],[88,-35.5],[72,-35],[72,-53]]) { const P=llUnloadPoses(ll,{x,z},gl,LL_TRANSPORT_HEADS,LL_SHORT_RUN,true,v); out.push('F '+x+','+z+' poses '+P.length);
 for (const q of P) { const from={x:q.d.x,z:q.d.z,h:q.h+Math.PI/2,straight:true}; const w=await articWayLooked(()=>articWayJob(ll,LL_ARTIC,from,goal,[goal],articRoom(ll,from,[goal],LL_ROUND,llHighEmpty(ll)),undefined,ARTIC_LOOKS)); out.push([q.h.toFixed(2),q.d.x.toFixed(0),q.d.z.toFixed(0),'D',Math.hypot(goal.x-from.x,goal.z-from.z).toFixed(0),'way',w.length?w.dense.length:0,'wo',await llWayOut(ll,q.d,q.h)].join(' ')); } }
return out.join(' | '); })()
