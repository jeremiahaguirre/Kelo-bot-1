// fresh
globalThis.KIND="screenplant";
const kind=globalThis.KIND||'crusher';quarryState().stage=3; quarryBuild3D(); if(typeof quarryTerrainRefresh==='function')quarryTerrainRefresh();
if(kind==="screenplant"){const c=qmPlant("crusher"),w=qmWorkPlace("crusher");c.x=w.x;c.z=w.z;c.rotY=0;c.qpSet=true;}const v=qmPlant(kind); globalThis.LL=state.vehicles.find(q=>q.kind==='lowloader');await FREE();const at=qmWorkPlace(kind);
LL.x=-34;LL.z=-173.1;LL.rotY=Math.PI;LL.trailerYaw=0;LL.load=v.id;LL.llExt=llExtNeed(v,vehicleMeshes[v.id]);v.llHaul={to:{x:at.x,z:at.z},job:'t',loadedBack:false,onLowloader:LL.id,tied:true};
{const U=vehicleMeshes[LL.id].userData;U.llAxle=null;U.llArtic=0;}renderVehicles3D();for(let i=0;i<30;i++)await C.go(1000/30);__put(-34,-165);const n0=maintLog.length;
const r=await JOB(()=>qmSetUp(kind),600,LL);
return r.replace(/T .*\n/,'\n')+'\n '+[v.x,v.z,v.rotY].map(q=>q.toFixed(1))+' want '+JSON.stringify(at)+' set '+v.qpSet+'\n'+maintLog.filter(e=>/artic|low|tow/.test(e.what)).slice(-14).map(e=>JSON.stringify(e).slice(0,200)).join('\n');
