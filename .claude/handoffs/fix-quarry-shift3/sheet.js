// sheet.js: one whole shift, a follow camera picture (nothing faded in it) and a wide one of each part, for shift.jpg
const Q=quarryState(); quarryRefresh(); const ex=findVehicle('excavator'),tr=findVehicle('truck'),R=quarryRamp(); Object.assign(ex,{x:-166,z:-236,rotY:0}); Object.assign(tr,{x:-160,z:-222,rotY:0}); __put(-172,-205); renderVehicles3D();
const wide=async(n,e,a,f)=>{const keep=[];for(const [m,k] of fcamFades){keep.push([m,m.material]);if(k.own)m.material=k.own;}await shoot(n,e,a,f);keep.forEach(([m,q])=>{m.material=q;});};
const want={}, clear=()=>[...fcamFades.values()].every(k=>!(k.k>.03)); let d=null; const T0=C.now,T=()=>((C.now-T0)/1000).toFixed(0);
const ask=(n,w)=>{if(!want[n])want[n]={at:C.now,w};}, y=p=>getAnalyticalGroundHeight(p.x,p.z);
const step=async()=>{await C.go(1000/30);const t=state.moodTitle,p=state.botPos,u=vehicleMeshes[ex.id].userData,m=vehicleMeshes[tr.id];
 if(/Drilling the blast/.test(t)&&(want.dt=want.dt||C.now)&&C.now-want.dt>45000)ask('1drill',()=>[[-219,20,-227],[-243,14,-245],50]);
 if(/Charging the holes/.test(t)&&keloClip.hint==='kneelOver'&&(want.kt=want.kt||C.now)&&C.now-want.kt>1500)ask('2charge',()=>[[p.x+5,y(p)+4,p.z+7],[p.x,y(p)+.8,p.z],50]);
 if(/Charging the holes/.test(t)&&(want.ct=want.ct||C.now)&&C.now-want.ct>90000)ask('2charge',()=>[[p.x+5,y(p)+4,p.z+7],[p.x,y(p)+.8,p.z],50]);
 if(blastFx&&(want.bt=want.bt||C.now)&&C.now-want.bt>1500)ask('3blast',()=>[[-205,20,-205],[-243,7,-243],50]);
 if(/Driving the excavator/.test(t)&&state.riding===ex.id&&Math.hypot(ex.x+231,ex.z+231)>0&&Math.hypot(p.x+231,p.z+231)<3&&!want.lf&&clear()){want.lf=1;await shoot('4loadf');}
 if(u.rockScoop&&u.rockScoop.visible&&(want.lt=want.lt||C.now)&&C.now-want.lt>9500)ask('4load',()=>[[ex.x+13,9,ex.z-3],[ex.x+1,2.5,ex.z+2],55]);
 if(m.userData.bed.rotation.z>.5&&(want.tt=want.tt||C.now)&&C.now-want.tt>2400)ask('5tip',()=>[[R.x-4,R.y+11,R.z+13],[R.x+1,R.y+5,R.z],55]);
 if(Q.crush&&Q.crush.until&&/Starting|gloves/.test(t))ask('6crush',()=>[[R.x+10,R.y+13,R.z+14],[R.x+8,R.y+4,R.z],55]);
 for(const n in want){const k=want[n];if(!k||!k.w)continue;if(!k.wd){k.wd=1;await wide(n+'w',...k.w());} if(!k.f&&(clear()||C.now-k.at>14000)){k.f=1;if(n!=='4load')await shoot(n+'f');out.push(n+' '+T()+' faded '+[...fcamFades.values()].filter(q=>q.k>.03).length);}}};
let title='';(async()=>{let r;do{state.isPracticing=true;quarryBusy='t';quarryJobActive=true;r=await quarryShift();quarryBusy=null;if(r==='crushing'){await wait(4000);if(quarryCrushRunning())Q.crush.until=Math.min(Q.crush.until,Date.now()+40000);while(quarryCrushRunning())await wait(400);}}while(r==='crushing');out.push('shift '+r);state.moodTitle='Walking home';state.targetPos={x:4,z:-9};await wait(16000);ask('7home',()=>[[state.botPos.x+9,y(state.botPos)+5,state.botPos.z+3],[state.botPos.x-3,y(state.botPos)+1.5,state.botPos.z-1],55]);await wait(3000);return r;})().then(r=>d='r '+r,e=>d='ERR '+e.stack);
while(!d&&C.now-T0<2400000)await step(); out.push(T()+' '+d);
