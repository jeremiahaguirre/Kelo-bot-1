// fresh
const ex=state.vehicles.find(q=>q.kind==='excavator'),tr=state.vehicles.find(q=>q.kind==='truck'),Q=quarryState();await FREE();
let face=null;const dv=driveVehicle;const calls=[];
driveVehicle=async function(v,t,l,o){if(!v||v.id!==ex.id&&v.id!==tr.id)return dv(v,t,l,o);
 if(v.id===ex.id){v.x=t.x;v.z=t.z;v.rotY=0;renderVehicles3D();calls.push('ex put at '+t.x.toFixed(0)+','+t.z.toFixed(0));return true;}
 if(!calls.some(c=>/truck/.test(c))){v.x=t.x+30;v.z=t.z+14;v.rotY=Math.PI-0.4;renderVehicles3D();await wait(1500);__put(v.x+3,v.z+5);}
 const r=await dv(v,t,l,o);calls.push('truck to '+t.x.toFixed(0)+','+t.z.toFixed(0)+' = '+r+' stands '+v.x.toFixed(1)+','+v.z.toFixed(1)+','+v.rotY.toFixed(2)+' says '+String(state.speechBubble).slice(0,50));return r;};
Q.shiftWork={blasted:true};
let d;(async()=>{state.isPracticing=true;try{return await quarryShift();}finally{state.isPracticing=false;}})().then(q=>d='R'+q,e=>d='E'+e.stack);
const t=C.now,r0=C.real(),W={},ev=globalThis.EV=[];let last='',title='';
while(!d&&C.now-t<900000&&C.real()-r0<110000){await C.go(1000/30);if(state.moodTitle!==title){title=state.moodTitle;ev.push(((C.now-t)/1000).toFixed(0)+' '+title);}
 const m=vehicleMeshes[ex.id],u=m.userData,k=[u.house.rotation.y,u.boom.rotation.z,u.stick?u.stick.rotation.z:0].map(q=>q.toFixed(2)).join();if(k!==last&&C.now%99<34){last=k;m.updateMatrixWorld(true);const B=vsPlace(vsBoxes(ex.id,m).out,m.position.x,m.position.y,m.position.z,m.rotation.y),A=[];vsVehiclesNear(m.position.x,m.position.z,20,new Set([ex.id]),A);for(const [w,q] of vsTouches(B,A,0)){const e=W[w.name.slice(2,14)]=W[w.name.slice(2,14)]||{n:0,max:0};e.n++;if(q>e.max){e.max=+q.toFixed(2);e.pose=k;}}}
 if(calls.filter(c=>/truck/.test(c)).length>1)break;}
driveVehicle=dv;ev.push('NOTES '+drvLog.slice(-26).map(e=>JSON.stringify(e).slice(0,170)).join('\n'));return d+' '+((C.now-t)/1000).toFixed(0)+' s\n'+calls.join('\n')+'\ntouch '+JSON.stringify(W)+'\n'+ev.slice(-3).join('\n');
