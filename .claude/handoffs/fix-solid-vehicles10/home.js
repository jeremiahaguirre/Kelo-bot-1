// fresh
globalThis.START=[72,-88.3,Math.PI/2];globalThis.HOME=1;
const ll=state.vehicles.find(q=>q.kind==='lowloader');await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);
const put=(x,z,r)=>{ll.x=x;ll.z=z;ll.rotY=r;ll.trailerYaw=0;const U=vehicleMeshes[ll.id].userData;U.llAxle=null;U.llArtic=0;renderVehicles3D();};
const o=[];if(typeof globalThis.START!=='undefined'){put(...globalThis.START);await C.go(400);}
const r=await JOB(()=>typeof globalThis.HOME!=='undefined'?llRigHome(ll):driveVehicle(ll,{x:-11,z:-161.3},'t'),300,ll);
return r.slice(0,2600)+'\n'+maintLog.filter(e=>/artic|parked/.test(e.what)).slice(0,14).map(e=>JSON.stringify(e).slice(0,150)).join('\n');
