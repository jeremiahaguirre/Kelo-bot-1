// BUG-159 live: a pallet standing in the hangar taken up to floor 3 and set down there (js/liftpallets.js liftPalletTrip), every
// frame: jumps of the pallet and the truck, the pallet's height over the deck. Run with fix-ws-plasma-probes/look.cjs, a shots dir.
// MODE=old: the old forkliftDeliverUpstairs (on a build from before).
state.isBusy=false; const out={warn:[],ev:[]}; const cw=console.warn; console.warn=(...a)=>{ if(!String(a[0]).startsWith('GL')) out.warn.push(a.map(x=>x&&x.stack?x.stack.slice(0,300):String(x)).join(' ').slice(0,300)); cw(...a); };
if(!theForklift()){ state.belongings.push({name:'An electric forklift',category:'vehicle'}); registerVehicle('An electric forklift'); } const v=theForklift(); v.charge=100; state.knowHow=state.knowHow||{}; state.knowHow.forklift={at:Date.now(),from:'probe',how:''}; renderVehicles3D(); await wait(1500);
const park=workshopHangarBays('parking')[0], what='glass batch';
state.workshop=state.workshop||{}; if(typeof liftPalletNext==='function'){ state.workshop.pallets=[{what,x:park.x,z:park.z,at:Date.now()}]; out.restored=liftPalletsRestore(); }
{ const b=boardingSpot(v); state.botPos={x:b.x,z:b.z}; state.targetPos={...state.botPos}; keloGroup.position.x=b.x; keloGroup.position.z=b.z; }
const next=typeof liftPalletNext==='function'?liftPalletNext():null; out.next=next&&{floor:next.floor}; const pal=next&&next.obj;
let ft=0,stop=false,lp=null,lt=null,pj=0,tj=0,mood='',minGap=9; const T0=performance.now();
const mon=(async()=>{ while(!stop){ await keloNextFrame(); const m=vehicleMeshes[v.id]; if(state.moodTitle!==mood){ mood=state.moodTitle; out.ev.push(Math.round((performance.now()-T0)/1000)+'s '+mood); }
 if(m){ const q=m.position; if(lt){ const d=q.distanceTo(lt)/1.6*100; if(d>12) (out.jumps=out.jumps||[]).push([r2(d),r2(lt.x),r2(q.x),r2(lt.z),r2(q.z),Math.round(performance.now()-ft)].join(' ')); if(d>tj){ tj=d; out.truckAt=[mood,Math.round(performance.now()-ft)+' ms frame',r2(q.x),r2(q.z)]; } } ft=performance.now(); lt=q.clone(); }
 if(pal){ const w=pal.getWorldPosition(V()); if(lp){ const d=w.distanceTo(lp)/1.6*100; if(d>pj){ pj=d; out.palletAt=mood; } } lp=w; } } })();
const res=Promise.race([next?liftPalletTrip(next):forkliftDeliverUpstairs(3,what),wait(280000).then(()=>'time')]);
let shot=false; const sh=(async()=>{ while(!stop&&pal){ await wait(150); if(!shot&&/^Setting the pallet of/.test(state.moodTitle)){ shot=true; const y=wsFloorY(3)-WS_F1; await shoot('setdown',[1.2,y+4.2,-6.6],[5.85,y+0.8,-2.2],60); } } })();
out.res=await res; stop=true; await mon; await sh; const m=vehicleMeshes[v.id];
Object.assign(out,{palletStepCm:r2(pj),truckStepCm:r2(tj),truck:[r2(v.x),r2(v.z),v.plugged],charger:[FORKLIFT_CHARGER.park.x,FORKLIFT_CHARGER.park.z],onForks:m.userData.load.children.length,recs:state.workshop.pallets,crate:v.flCrate||null,charge:v.charge});
if(pal){ pal.updateWorldMatrix(true,true); const b=new THREE.Box3().setFromObject(pal), fy=wsGroup.position.y+WS_F3; out.pallet={parent:pal.parent===wsFloor3?'floor 3':String(pal.parent&&pal.parent.type),underCm:r2((b.min.y-fy)/1.6*100),x:[r2(b.min.x-WORKSHOP_SITE.x),r2(b.max.x-WORKSHOP_SITE.x)],z:[r2(b.min.z-WORKSHOP_SITE.z),r2(b.max.z-WORKSHOP_SITE.z)]}; out.room=liftPalletRoom(3); out.gate=liftNorthGates[3].k;
 const y=wsFloorY(3)-WS_F1; wsSetDecksFor(3); await shoot('after',[1.2,y+4.2,-6.6],[5.85,y+0.8,-2.2],60); }
return out;
