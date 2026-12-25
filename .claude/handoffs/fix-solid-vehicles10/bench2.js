const o=[];const ll=state.vehicles.find(q=>q.kind==='lowloader');ll.x=-5;ll.z=-84;ll.rotY=0;ll.load=null;renderVehicles3D();for(let i=0;i<5;i++)await C.go(33);
const H=llHighEmpty(ll),G=[-41,-84,Math.PI/2],P=Math.PI;
const K=[];for(const e of [0,.3,-.3,.6]){K.push(['e'+e,[88.68+e,-76,P/2],G]);K.push(['se'+e,[80.28+e,-96.28,P*.75],G]);}
K.push(['pump',[-5,-84,P/2],[-11,-161.3]],['pump2',[-4.6,-83.8,P/2],[-11,-161.3]],['92',[92,-80,P*.75],G],['92b',[92.4,-80.3,P*.75],G],['back',[72,-72.3,P],G],['arr',[112,-127,0],[63.8,-79.8,P*.75]],['arr2',[112.2,-43,0],[75.3,-63.3,P*.75]],['mead',[112,-127,0],[-34,-10.6]]);
const rooms=K.map(([n,f,g])=>articRoom(ll,{x:f[0],z:f[1]},[{x:g[0],z:g[1]}],LL_ROUND,H));
{const c={};let tot=0,s=[];
K.forEach(([n,f,g],i)=>{const t=C.real();const F={x:f[0],z:f[1],h:f[2],straight:true};const w=articAtOnce(articWayJob(ll,LL_ARTIC,F,{x:g[0],z:g[1],h:g[2]},[{x:g[0],z:g[1]}],rooms[i],undefined,LL_WAY_LOOKS));const ms=C.real()-t;tot+=ms;s.push(n+':'+(w.length?w.dense.length+'/'+maintLog[maintLog.length-1].looks:'-')+'/'+ms.toFixed(0));});
o.push(JSON.stringify(c)+' '+tot.toFixed(0)+' ms\n   '+s.join(' '));}
return o.join('\n');
