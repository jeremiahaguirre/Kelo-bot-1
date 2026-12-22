// (before 2026-12-22: forkliftDeliverUpstairs now takes a pallet that stands in the hangar; use fix-electronics-pallet-probe.js)
// The forklift with a load up the Workshop lift and down again, live: floor 3 (the platform starts upstairs), then floor 2.
state.isBusy=false; const out={warn:[],runs:[]}; const cw=console.warn; console.warn=(...a)=>{ if(!String(a[0]).startsWith('GL')) out.warn.push(a.map(x=>x&&x.stack?x.stack.slice(0,200):String(x)).join(' ').slice(0,250)); cw(...a); };
if(!theForklift()){ state.belongings.push({name:'An electric forklift',category:'vehicle'}); registerVehicle('An electric forklift'); } const v=theForklift(); v.charge=100; state.knowHow=state.knowHow||{}; state.knowHow.forklift={at:Date.now(),from:'probe',how:''}; renderVehicles3D(); await wait(1500);
{ const o=siteToWorld(workshopSite(),workshopSite().outside.x,workshopSite().outside.z,0); state.botPos={x:o.x,z:o.z}; state.targetPos={...state.botPos}; keloGroup.position.x=o.x; keloGroup.position.z=o.z; }
let stop=false, r=null, last=null, ly=null; const m=(async()=>{ while(!stop){ await keloNextFrame(); const q=vehicleMeshes[v.id]; if(!r||!q) continue; const x=q.position.x-WORKSHOP_SITE.x,z=q.position.z-WORKSHOP_SITE.z, on=wsOnLift({x,z}); r.top=Math.max(r.top,workshopTrip.liftY);
 if(ly!==null) r.liftStep=Math.max(r.liftStep,Math.abs(workshopTrip.liftY-ly)/1.6*100); ly=workshopTrip.liftY;
 if(last) r.truckStep=Math.max(r.truckStep,q.position.distanceTo(last)/1.6*100); last=q.position.clone();
 if(on&&workshopTrip.active){ r.onFrames++; const g=Math.abs(q.position.y-(wsGroup.position.y+WS_F1+workshopTrip.liftY))/1.6*100; r.gap=Math.max(r.gap,g); if(workshopTrip.liftY>0.05) r.truckUp=Math.max(r.truckUp,q.position.y-wsGroup.position.y); } } })();
for(const f of [3,2]){ for(let i=0;i<400&&(indoorTrip.active||state.isWalking||forkliftBusy);i++) await wait(100);
 if(f===3){ workshopTrip.liftY=WS_F2-WS_F1; wsUpdateLift(workshopTrip.liftY); }
 last=null; ly=null; const t=performance.now(); r={floor:f,top:0,truckUp:0,gap:0,liftStep:0,truckStep:0,onFrames:0}; log('start',f); try{ r.res=JSON.stringify(await forkliftDeliverUpstairs(f,'glass batch')); }catch(e){ r.err=e.message; } r.s=Math.round((performance.now()-t)/1000); r.endLift=workshopTrip.liftY; r.at=[r2(v.x-WORKSHOP_SITE.x),r2(v.z-WORKSHOP_SITE.z)]; ['top','truckUp','gap','liftStep','truckStep'].forEach(k=>r[k]=r2(r[k])); out.runs.push(r); log(JSON.stringify(r)); r=null; }
stop=true; await m; return out;
