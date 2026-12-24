// fresh
await FREE();for(let i=0;i<4000&&!vsMap.round;i++)await C.go(33);const bk=state.vehicles.find(q=>q.kind==='bike');const o=[];state.vehicles=state.vehicles.filter(q=>q.kind!=='scooter');
for(const s of [[24.8,-29.8],[34,12]]){bk.x=s[0];bk.z=s[1];renderVehicles3D();__put(s[0]+2,s[1]+2);for(let i=0;i<20;i++)await C.go(33);
const r=await JOB(async()=>{state.isPracticing=true;try{return await travelTo({x:-10,z:5});}finally{state.isPracticing=false;}},300,bk);
o.push('from '+s+'\n'+r.slice(0,900)+'\noff '+Math.hypot(state.botPos.x+10,state.botPos.z-5).toFixed(2));}
return o.join('\n');
