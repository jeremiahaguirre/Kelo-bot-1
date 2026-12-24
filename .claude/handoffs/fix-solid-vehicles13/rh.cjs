const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  const spot = arg.at");
const mod=src.slice(0,i)+`
  const N=[]; { const dn=drvNote; drvNote=function(w,e){ N.push(w+JSON.stringify(e||{}).replace(/"/g,'').slice(0,150)+'@'+state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0)); return dn.apply(this,arguments); }; }
  const ll=state.vehicles.find(v=>v.kind==='lowloader'); const T=[];
  Object.assign(ex,{x:arg.ex?arg.ex[0]:72,z:arg.ex?arg.ex[1]:-35,rotY:arg.ll[2]}); Object.assign(ll,{x:arg.ll[0],z:arg.ll[1],rotY:arg.ll[2],trailerYaw:0}); { const m=vehicleMeshes[ll.id]; m.userData.llAxle=null; m.userData.llArtic=0; } renderVehicles3D(); state.botPos={...boardingSpot(ll)}; state.targetPos={...state.botPos}; await wait(3000);
  { const w=articWholeWay; articWholeWay=async function(){ const t=window.__clock.now, r=await w.apply(this,arguments); N.push('WHOLE '+(r?r.length+':'+r.filter((q,i)=>i%6===0).map(q=>q.x.toFixed(0)+','+q.z.toFixed(0)).join(' '):r)+' '+Math.round(window.__clock.now-t)+'ms'); return r; }; }
  setInterval(()=>{ T.push(ll.x.toFixed(0)+','+ll.z.toFixed(0)); },3000);
  await step('home', async()=>{ const r=await llRigHome(ll); return r+' at '+ll.x.toFixed(1)+','+ll.z.toFixed(1)+' << '+N.join(' | ').slice(0,3500)+' TRACE '+T.join(' '); },500000);
}`;
const p=(ll,ex)=>({...x.dirt,play:{toString:()=>mod},arg:{ll,ex},game:700});
module.exports={r1:p([72,-6.7,-Math.PI/2]),r2:p([92,-33,-Math.PI/4],[72,-53]),r3:p([84,-51,-Math.PI/4],[72,-35])};
