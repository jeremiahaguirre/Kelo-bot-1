const fs=require('fs');
// mixer out to a place and home: from its bay, or put at `from`
const go=(goal,from)=>`(async()=>{ const T=__clock,v=state.vehicles.find(q=>vehicleTypeFor(q.name).kind==='mixer'); const bay={x:v.x,z:v.z}, b0=homeBayFor(v); v.fuel=100; ${from?`Object.assign(v,${JSON.stringify(from)}); renderVehicles3D(); await wait(1500);`:''}
 const t0=T.now; const r=await driveVehicle(v,${JSON.stringify(goal)},'Practising',{ownPower:true}); const s1=((T.now-t0)/1000).toFixed(0), d=Math.hypot(v.x-(${goal.x}),v.z-(${goal.z})).toFixed(1); await free(60); const t1=T.now; const h=await driveVehicle(v,bay,'Bringing the mixer home'); const at=[v.x,v.z,v.rotY||0].map(q=>q.toFixed(1)).join(); const off=Math.hypot(v.x-bay.x,v.z-bay.z).toFixed(1); return (r!==false&&h!==false&&d<20&&off<6)+' there '+r+' '+d+' off '+s1+' s, home '+h+' '+off+' off '+((T.now-t1)/1000).toFixed(0)+' s at '+at; })()`;
const E={}; const G={A:{x:201.6,z:-96.2},B:{x:149,z:-94},C:{x:239,z:-121},D:{x:146,z:-57.5},E:{x:292,z:-22},F:{x:112,z:-12},Z:{x:100,z:-22}};
for(const k in G) E['mx:'+k]={run:go(G[k]),day:200,hour:9}; E['mx:W']={run:go({x:146,z:-57.5},{x:190.6,z:-82.8,rotY:0.91}),day:200,hour:9}; E['mx:V']={run:go({x:201.6,z:-96.2},{x:190.6,z:-82.8,rotY:0.91}),day:200,hour:9};
fs.writeFileSync(__dirname+'/mx.json',JSON.stringify(E));
