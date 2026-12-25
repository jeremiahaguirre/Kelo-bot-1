const out=[];const n='Stand-up electric scooter';let v=state.vehicles.find(q=>/scooter/i.test(q.name));if(!v){state.toolInventory.push(n);v=registerVehicle(n);}renderVehicles3D();for(let i=0;i<300&&!vehicleMeshes[v.id];i++)await C.go(33);
state.knowHow=state.knowHow||{};const k=knowHowRule(v.name);if(k)state.knowHow[k.key]={at:1};
out.push(state.vehicles.map(q=>q.name.slice(0,18)+' '+[q.x,q.z,q.rotY].map(x=>(+x).toFixed(1))));
for(const [x,z,r] of [[44.5,1.5,-0.24]]){Object.assign(v,{x,z,rotY:r,fuel:100});renderVehicles3D();state.riding=null;state.botPos={...boardingSpot(v)};state.targetPos={...state.botPos};for(let i=0;i<60;i++)await C.go(33);
 const near=[...vsRecsOver(x-2.5,z-2.5,x+2.5,z+2.5,getIslandGroundHeight(x,z))].map(q=>{const o=q.o;let s='',p=o;for(let j=0;p&&j<4;j++,p=p.parent)s+=(p.name||p.type)+'<';const b=o?new THREE.Box3().setFromObject(o):null;return s+(b?[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].map(w=>w.toFixed(2)):'');});out.push(near);
 const t=C.now,r1=await __run(async()=>driveVehicle(v,{x:21.4,z:8.15},'a drive'),90);out.push([r1,[v.x,v.z,v.rotY].map(q=>q.toFixed(2)),drvLog.slice(-6)]);
 await __pic('wedge',[x+5,4,z+6],[x,0.6,z]);}
return out;
