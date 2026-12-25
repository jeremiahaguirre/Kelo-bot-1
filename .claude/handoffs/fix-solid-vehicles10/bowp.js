// fresh
globalThis.TOW='pickup';
await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);
const pv=state.vehicles.find(q=>q.kind==='paver'),tow=state.vehicles.find(q=>q.kind==='pickup');const D=state.fuelDepot;const o=[];
const dv=driveVehicle;driveVehicle=async function(v,t,l,op){const t0=C.now;const r=await dv(v,t,l,op);o.push('DRIVE '+v.kind+' to '+[t.x,t.z].map(q=>q.toFixed(1))+' via '+(op&&op.via?[op.via.x,op.via.z].map(q=>q.toFixed(1)):'-')+' = '+r+' stands '+[v.x,v.z].map(q=>q.toFixed(1))+' off '+Math.hypot(v.x-t.x,v.z-t.z).toFixed(1)+' '+((C.now-t0)/1000).toFixed(0)+' s');return r;};
o.push('paver '+[pv.x,pv.z,pv.rotY].map(q=>(+q).toFixed(1))+' need '+fuelNeedL(pv));if(typeof vehFuel!=='undefined'){}pv.fuel=Math.min(+pv.fuel||0,10);o.push(JSON.stringify(Object.keys(pv).filter(k=>/fuel|odo|km/i.test(k)).map(k=>[k,pv[k]]))+' need '+fuelNeedL(pv));
for(const n of ['fuelWalkTo','fuelHitchUp','smClock']){const f=globalThis[n];const g=n==='smClock'?function(...a){const q=f.apply(this,a);const ov=q.over;if(ov)q.over=()=>{const z=ov();if(z&&!q.said){q.said=1;o.push('CLOCK over '+JSON.stringify(a[2])+' '+q());}return z;};return q;}:async function(...a){const q=await f.apply(this,a);o.push(n+' '+(n==='fuelWalkTo'?[a[0].x,a[0].z].map(k=>k.toFixed(1)):'')+' = '+q+' he '+[state.botPos.x,state.botPos.z].map(k=>k.toFixed(1)));return q;};globalThis[n]=g;}
if(globalThis.TOW)fuelTowVehicle=()=>state.vehicles.find(q=>q.kind===globalThis.TOW);
const r=await JOB(async()=>{state.isPracticing=true;try{return await fuelBringToMachine(pv,'diesel',14);}finally{state.isPracticing=false;}},900,tow);driveVehicle=dv;const b=fuelDepotBowser.position;
o.push('need now '+fuelNeedL(pv)+' bowser '+[b.x,b.z].map(q=>q.toFixed(1)));return o.join('\n')+'\n'+r+'\n'+state.vehicles.filter(q=>Math.hypot(q.x-10,q.z+155)<30).map(q=>q.kind+' '+q.x+','+q.z+','+(+q.rotY||0).toFixed(1)).join('; ');
