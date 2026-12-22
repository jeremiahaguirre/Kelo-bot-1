// Every Workshop lift trip, live: 1>2, 2>3, 3>1, up by the lift and down by the stairs, then the lift called; his body against the masts,
// the gate's leaves and the platform, each frame. MODE unused. Run with fix-ws-plasma-probes/look.cjs.
state.isBusy = true; for (let i=0;i<150&&(indoorTrip.active||state.isWalking);i++) await wait(100);
const out={trips:[],bad:[]}; let stop=false, leg='', mast=9, leaf=9, feet=0, lastY=null, jump=0, n=0;
const S0=WORKSHOP_SITE, mz=WS_LIFT.z+WS_LIFT.d/2-1.0;
const meas=async()=>{ let lp=null; while(!stop){ await keloNextFrame(); if(!indoorTrip.active) {lp=null; continue;} n++; const p=keloGroup.position, x=p.x-S0.x, z=p.z-S0.z;
  const dx=Math.max(0,3.53-x,x-3.85), dz=Math.max(0,mz-0.16-z,z-mz-0.16); mast=Math.min(mast,Math.hypot(dx,dz));
  for(const l of wsGroup.userData.liftLandings){ const gy=wsFloorY(l.floor); if(Math.abs(p.y-wsGroup.position.y-gy)>0.6) continue; for(const f of l.leaves){ const w=l.gate.localToWorld(f.clone()); const lz=Math.max(0,Math.abs(w.z-p.z)-0.19), lx=Math.abs(w.x-p.x); const d=Math.hypot(lx,lz); if(d<leaf){leaf=d; out.leafAt=[leg,r2(x),r2(z),'k',r2(l.k),l.open].join(' ');} } }
  if(wsOnLift({x,z})){ const g=Math.abs(p.y-(wsGroup.position.y+WS_F1+workshopTrip.liftY)); if(g>feet){feet=g; out.feetAt=[leg,r2(x),r2(z),r2(p.y),r2(workshopTrip.liftY)].join(' ');} }
  if(lastY!==null&&Math.abs(workshopTrip.liftY-lastY)>jump) jump=Math.abs(workshopTrip.liftY-lastY); lastY=workshopTrip.liftY; } };
const m=meas();
const go=async(label,stops)=>{ leg=label; const t=performance.now(); const r=await goIntoWorkshop({title:label,stops}); out.trips.push([label,JSON.stringify(r),((performance.now()-t)/1000).toFixed(0)+'s','liftY',r2(workshopTrip.liftY)].join(' ')); };
const near={1:{x:2.6,z:5.3},2:{x:2.0,z:4.4},3:{x:2.6,z:5.4}}, at=f=>({floor:f,stand:near[f],act:async ctx=>{log('at floor',f); await ctx.wait(200); return true;}});
const base=wsChooseFloorRoute; let force=null; wsChooseFloorRoute=(...a)=>force||base(...a);
force='lift'; await go('up 1>2>3 and down by the lift',[at(1),at(2),at(3),at(2)]);
let k=0; wsChooseFloorRoute=()=>['lift','stairs','lift','lift'][k++]||'lift';
await go('up by the lift, down the stairs at once, up again: called',[at(2),at(1),at(3)]);
for(let i=0;i<400&&workshopTrip.liftY>0.001;i++) await wait(50); await wait(300);
stop=true; await m; Object.assign(out,{frames:n,mastCm:r2(mast/1.6*100),leafCm:r2(leaf/1.6*100),feetOffPlatformCm:r2(feet/1.6*100),liftStepCm:r2(jump/1.6*100),endY:workshopTrip.liftY}); return out;
