const fs=require('fs');
// a vehicle along the plant's loop, the dog in its lane: standing (stay), asleep (sleep); in the evening too
const go=(kind,how,who='companionPet')=>`(async()=>{ const T=__clock,v=state.vehicles.find(q=>vehicleTypeFor(q.name).kind==='${kind}'); if(!v) return 'no such'; const c=${who}; if(!c) return 'no pet'; v.fuel=100; Object.assign(v,{x:285,z:-22,rotY:Math.PI}); renderVehicles3D(); __put(285,-26); await wait(1500);
 const keep=()=>{ c.pos.x=225; c.pos.z=-22; c.speed=0; ${how==='sleep'?`c.mode='rest'; c.restHere=true; c.modeUntil=1e9;`:`c.mode='idle'; c.modeUntil=1e9;`} }; const id=setInterval(()=>{ if(!state.riding||v.x&&state.botPos.x>262) keep(); },30);
 let near=99,slow=99,path=[]; const id2=setInterval(()=>{ if(state.riding!==v.id) return; const d=Math.hypot(state.botPos.x-c.pos.x,state.botPos.z-c.pos.z); if(d<near) near=d; if(d<30) slow=Math.min(slow,keloMotion.speed||0); if(typeof __P!=='undefined'&&d<14) __P('dog '+c.pos.x.toFixed(1)+','+c.pos.z.toFixed(1)+' '+c.mode+' v '+(keloMotion.speed||0).toFixed(1)+' '+state.botPos.x.toFixed(1)); },400);
 const t0=T.now; const r=await driveVehicle(v,{x:146,z:-22},'A drive'); clearInterval(id); clearInterval(id2); return (r!==false&&Math.hypot(v.x-146,v.z+22)<8)+' '+r+' '+((T.now-t0)/1000).toFixed(0)+' s, nearest '+near.toFixed(1)+' slowest '+slow.toFixed(1); })()`;
const O={}; const add=(n,k,h,hour,w)=>O['dog:'+n]={run:go(k,h,w),day:200,hour};
add('mixer stands day','mixer','stand',10); add('truck asleep day','truck','sleep',10); add('pickup asleep night','pickup','sleep',22); add('grader stands night','grader','stand',22); add('bike stands day','bike','stand',10); add('mixer friend day','mixer','stand',10,'companionBot');
fs.writeFileSync(__dirname+'/dog.json',JSON.stringify(O));
