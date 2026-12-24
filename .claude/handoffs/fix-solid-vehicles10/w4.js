// fresh
await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);const o=[];decideNextAction=async()=>{};state.vehicles=state.vehicles.filter(q=>!/bike|scooter/.test(q.kind));const r0=C.real();let n=0;
const L={...TOWN_LOCATIONS,lighthouse:{x:-50,z:3.2}};const order=[];for(const k of ['cyber','post_office','cafe','couch','storehouse','bed'])order.push(k,'shoreline','lighthouse','garden','shoreline','couch');
for(const k of order){if(C.real()-r0>100000)break;const g=L[k],f={...state.botPos};let d=false,still=0,at=null,lx=f.x,lz=f.z,ride='';const t=C.now;n++;
(async()=>{state.isPracticing=true;await travelTo({x:g.x,z:g.z});})().then(q=>{d=true;});
while(!d&&C.now-t<150000){state.isPracticing=true;await C.go(1000/30);if(state.riding)ride='R';if(Math.hypot(state.botPos.x-lx,state.botPos.z-lz)<.02){still++;if(still===45)at=state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1);}lx=state.botPos.x;lz=state.botPos.z;}
const off=Math.hypot(state.botPos.x-g.x,state.botPos.z-g.z);if(still>200||off>3)o.push(k+ride+' from '+[f.x,f.z].map(q=>q.toFixed(1))+' '+((C.now-t)/1000).toFixed(0)+' s still '+(still/30).toFixed(0)+' s at '+at+' off '+off.toFixed(1)+' end '+[state.botPos.x,state.botPos.z].map(q=>q.toFixed(1))+' '+(state.walkBlocked?state.walkBlocked.why:''));}
state.isPracticing=false;return n+' walks\n'+o.join('\n');
