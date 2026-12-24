const v=state.vehicles.find(q=>q.kind==='excavator'),o=[];globalThis.LL=state.vehicles.find(q=>q.kind==='lowloader');await FREE();
LL.x=112.2;LL.z=-43;LL.rotY=-Math.PI/2;LL.trailerYaw=0;LL.load=v.id;v.llHaul={to:{x:72,z:-60},job:'t',loadedBack:false,onLowloader:LL.id,tied:true};
{const U=vehicleMeshes[LL.id].userData;U.llAxle=null;U.llArtic=0;}renderVehicles3D();for(let i=0;i<30;i++)await C.go(1000/30);__put(106,-43);const n0=C.now;
const r=await JOB(()=>driveVehicle(v,{x:72,z:-60},'t'),600,LL);
return r+'\n '+[v.x,v.z,v.rotY].map(q=>q.toFixed(1))+'\n'+maintLog.filter(e=>/artic|low|tow/.test(e.what)&&!/lead-in/.test(e.what)).slice(-24).map(e=>JSON.stringify(e).slice(0,170)).join('\n');
