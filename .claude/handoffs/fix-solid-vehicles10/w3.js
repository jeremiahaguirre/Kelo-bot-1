// fresh
await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);const o=[];decideNextAction=async()=>{};state.isPracticing=true;const r0=C.real();let n=0;
const L={...TOWN_LOCATIONS,lighthouse:{x:-50,z:3.2}};const order=[];for(const k of ['post_office','cyber','cafe','storehouse','couch','garden','meadow','bed'])order.push(k,'shoreline','lighthouse','garden','shoreline','couch');
for(const k of order){if(C.real()-r0>115000)break;const g=L[k],f={...state.botPos};let d=false,still=0,at=null,lx=f.x,lz=f.z;const t=C.now;n++;
state.targetPos={x:g.x,z:g.z};waitForArrival(90000).then(q=>{d=true;});
while(!d&&C.now-t<100000){state.isPracticing=true;await C.go(1000/30);if(Math.hypot(state.botPos.x-lx,state.botPos.z-lz)<.02){still++;if(still===45)at=state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1);}lx=state.botPos.x;lz=state.botPos.z;}
const off=Math.hypot(state.botPos.x-g.x,state.botPos.z-g.z);if(still>150||off>3)o.push(k+' from '+[f.x,f.z].map(q=>q.toFixed(1))+' '+((C.now-t)/1000).toFixed(0)+' s still '+(still/30).toFixed(0)+' s at '+at+' off '+off.toFixed(1)+' end '+[state.botPos.x,state.botPos.z].map(q=>q.toFixed(1))+' '+(state.walkBlocked?state.walkBlocked.why:''));}
state.isPracticing=false;return n+' walks\n'+o.join('\n');
