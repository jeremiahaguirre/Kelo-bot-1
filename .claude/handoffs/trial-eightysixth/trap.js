const n='Stand-up electric scooter';let v=state.vehicles.find(q=>/scooter/i.test(q.name));if(!v){state.toolInventory.push(n);v=registerVehicle(n);}renderVehicles3D();for(let i=0;i<300&&!vehicleMeshes[v.id];i++)await C.go(33);
state.knowHow=state.knowHow||{};const k=knowHowRule(v.name);if(k)state.knowHow[k.key]={at:1};const out=[];
for(const [x,z,r] of [[44.5,1.5,-0.24],[43.5,1.5,-0.24],[44.5,2.5,-0.24],[44.5,1.5,1.4],[42.5,1.5,1.4],[44.5,0,1.4]]){if(state.riding){state.riding=null;}Object.assign(v,{x,z,rotY:r,fuel:100});renderVehicles3D();state.botPos={...boardingSpot(v)};state.targetPos={...state.botPos};for(let i=0;i<60;i++)await C.go(33);
 const r1=await __run(async()=>driveVehicle(v,{x:21.4,z:8.15},'a drive'),70);out.push([[x,z,r].join(','),r1[0],r1[1],'ends '+[v.x,v.z].map(q=>q.toFixed(1))]);for(let i=0;i<90;i++)await C.go(33);}
return out;
