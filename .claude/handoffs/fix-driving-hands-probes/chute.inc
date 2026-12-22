const SHOW=0;// Fast drives for tuning: the game's own planner and movement steps (keloWalkStep) on a clock of its own, nothing drawn. Not a proof: that is live.
readyToOperate=()=>true;ensureAggregatePlantState();state.batchPlant.stage='done';await settled();
const real=performance.now.bind(performance);let vt=null;performance.now=()=>vt===null?real():vt;
wsDoorKeloStepBlocked=()=>false;   // (a door opens with the frames: here it is open)
if(typeof manCornerLast==='undefined')globalThis.manCornerLast={};   // (an older build)
let NOTES=[];const on=drvNote;drvNote=function(w,e){NOTES.push([w,JSON.stringify(e||{}).slice(0,90),R(state.botPos.x,1),R(state.botPos.z,1),R(state.botRotY)].join(' '));return on.apply(this,arguments);};
keloClipHolds=()=>false;
const CT={n:0,ms:0,max:0,plan:0,pmax:0};if(typeof manCorner==='function'){const f=manCorner;manCorner=(...a)=>{const t=real(),k=vt;const p0=performance.now;performance.now=real;try{return f(...a);}finally{performance.now=p0;const d=real()-t;if(d>.05){CT.n++;CT.ms+=d;CT.max=Math.max(CT.max,d);}}};}
const PT=[];{const f=manPlanJob;manPlanJob=(...a)=>{const j=f(...a);let ms=0;return{step:x=>{const t=real(),p0=performance.now;performance.now=real;let r;try{r=j.step(x);}finally{performance.now=p0;}ms+=real()-t;if(r.done)PT.push([Math.round(ms),r.traj?1:0,a[3]&&a[3].rig?'corner':'other']);return r;}};};}
let GAVE=null;const wg=walkGiveUp;walkGiveUp=function(w){GAVE=w;return wg.apply(this,arguments);};
// from {x,z,h}, to {x,z,rotY?}: the plain part of driveVehicle (vehicles.js), max `lim` game seconds
const fast=(v,from,to,lim=400)=>{const m=vehicleMeshes[v.id],me=drvSize(v,m);const cab=keloCabBoarding;keloCabBoarding=()=>false;NOTES=[];GAVE=null;const wall=real();let wmax=0;vt=real();
 if(typeof indoorTrip!=='undefined'&&indoorTrip){indoorTrip.active=false;indoorTrip.pos=null;}state.riding=v.id;state.ridingMode='land';state.ridingSpeed=(vehicleTypeFor(v.name)||{}).speed||1;state.walkBlocked=null;state.botPos={x:from.x,z:from.z};state.botRotY=from.h;state.targetPos={x:to.x,z:to.z};manLastRide=undefined;manRideReset();manState.traj=null;manState.failed=[];manCornerLast.x=Infinity;manCornerLast.solid=null;manCornerLast.job=null;manCornerLast.planX=Infinity;manTurnTried.at=0;manLoopLast.key='';drvState.blockedFor=null;drvState.lastStop=0;drvState.stuck=null;drvState.stuckRide=null;currentPathKey='';currentPath=[];pathLastPos=null;keloMotion.heading=from.h;keloMotion.lastX=null;
 const posed=Number.isFinite(to.rotY);let town=0,deep=0,at=null,t=0,re=false,jump=0;const T=TOWN_NO_VEHICLES,tr=[];
 if(posed)manSetPoseGoal(to);
 for(;t<lim;t+=1/60){vt+=1000/60;keloSim.lastT=vt;keloSim.step++;const b={x:state.botPos.x,z:state.botPos.z},w0=real();keloWalkStep(1/60,vt/1000);wmax=Math.max(wmax,real()-w0);const p=state.botPos,h=state.botRotY,s=Math.hypot(p.x-b.x,p.z-b.z);jump=Math.max(jump,s);
  if(Math.round(t*60)%60===0)tr.push(R(p.x,1)+'/'+R(p.z,1)+'/'+R(h));
  if(inTownNoVehicles(p.x,p.z,0))town++;
  for(const f of[-.5,-.25,0,.25,.5])for(const k of[-1,1]){const u=me.cx+f*me.len,x=p.x+Math.sin(h)*u+Math.cos(h)*k*me.half,z=p.z+Math.cos(h)*u-Math.sin(h)*k*me.half;if(inTownNoVehicles(x,z,0)){const q=Math.min(x-T.minX,T.maxX-x,z-T.minZ,T.maxZ-z);if(q>deep){deep=q;at=[R(p.x,1),R(p.z,1),R(h)];}}}
  const d=Math.hypot(p.x-to.x,p.z-to.z);if(posed&&!re&&d<36&&!manState.traj){re=true;currentPathKey='';}
  if(!manState.traj&&(posed?(d<1.6&&Math.abs(manWrap(state.botRotY-to.rotY-Math.PI/2))<0.15):d<1.2))break;   // (there: driveVehicle ends the ride)
  if(GAVE)break;if(!keloSim.walking&&!manState.traj)break;}
 manSetPoseGoal(null);keloCabBoarding=cab;const p=state.botPos,d=Math.hypot(p.x-to.x,p.z-to.z),herr=posed?Math.abs(manWrap(state.botRotY-to.rotY-Math.PI/2)):0;state.riding=null;vt=null;
 return{ok:!GAVE&&d<4,gave:GAVE,end:[R(p.x,1),R(p.z,1),R(state.botRotY)],off:R(d),herr:R(herr),s:Math.round(t),town,deep:R(deep),at,jump:R(jump),wall:Math.round(real()-wall),wmax:Math.round(wmax),n:NOTES,tr};};
const sumn=n=>{const c={};n.forEach(x=>{const k=x.split(' ')[0];c[k]=(c[k]||0)+1;});return ['turn-start','turn-spot','manoeuvre-failed','manoeuvre-timeout','back-off','stop-building','stop-slope','corner','corner-plan','blocked','goal-moved'].filter(k=>c[k]).map(k=>k+':'+c[k]).join(' ');};

const v=await REG('A concrete mixer truck');await sleep(1200);
const to={x:178.96,z:-57.45},H=[-1,4.17,1.57,3.14,0];let n=0,ok=0,mx=0;const B0=performance.now();for(const [x,z] of [[118,-16],[132,-22],[125,-20],[150,-40]])for(const h of H){if(performance.now()-B0>50000)break;v.x=300;const r=fast(v,{x,z,h},to,200);n++;if(r.ok)ok++;mx=Math.max(mx,r.s);if(!r.ok||r.s>90||n<3)log(x,z,h,r.ok,r.gave,r.end,r.s+'s','\n  '+r.n.slice(0,20).join('\n  '),'\n'+r.tr.slice(0,30).join(' '));await sleep(0);}log('CHUTE',ok,'of',n,'longest',mx+' s');