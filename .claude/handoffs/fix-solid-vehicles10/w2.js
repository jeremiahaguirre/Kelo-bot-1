// fresh
await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);const o=[];decideNextAction=async()=>{};state.isPracticing=true;const r0=C.real();let n=0;
for(const g of [[-50,3.2],[-9.5,5]])for(const x of [2.4,3.4,4.4,5.4])for(const z of [10,11.2,12,12.7,13.4]){if(C.real()-r0>100000)break;
__put(x,z);for(let i=0;i<10;i++)await C.go(33);const f={...state.botPos};let d=false,still=0,at=null,lx=f.x,lz=f.z;const t=C.now;n++;
state.targetPos={x:g[0],z:g[1]};waitForArrival(90000).then(q=>{d=true;});
while(!d&&C.now-t<100000){state.isPracticing=true;await C.go(1000/30);if(Math.hypot(state.botPos.x-lx,state.botPos.z-lz)<.02){still++;if(still===45)at=state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1);}lx=state.botPos.x;lz=state.botPos.z;}
if(still>45)o.push([x,z]+' -> '+g+' '+((C.now-t)/1000).toFixed(0)+' s still '+(still/30).toFixed(0)+' s at '+at+' end '+[state.botPos.x,state.botPos.z].map(q=>q.toFixed(1))+' '+(state.walkBlocked?state.walkBlocked.why:''));}
state.isPracticing=false;return n+' walks\n'+o.join('\n');
