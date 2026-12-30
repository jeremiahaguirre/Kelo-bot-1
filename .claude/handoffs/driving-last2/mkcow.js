const fs=require('fs');
// a cow or a hen in the farm's lane before the grain truck: she goes on after a while (as with the herd on its way), or stays there
const go=(kind,stay,x=369.4,z=-55)=>`(async()=>{ const P=l=>console.log('PROG '+(__clock.now/1000).toFixed(1)+' '+l), T=__clock,v=state.vehicles.find(q=>q.name===FARM_MACHINES.truck.ask); v.fuel=100; await wait(1500);
 const all=[...farm2V.sprites.values()], s=all.find(q=>q.kind${kind==='hen'?"==='hen'":"!=='hen'&&!(q.ref&&q.ref.calf)"}&&!q.dead&&!q.boarded); if(!s) return 'no ${kind} '+all.map(q=>q.kind).join(); P('ANIMAL '+s.id+' '+s.kind+' '+s.area+' near '+farmGroup.userData.near);
 let hold=true, near=99, slow=99, stood=0, off=0; const X=${x},Z=${z}; const id=setInterval(()=>{ if(!hold) return; s.x=X; s.z=Z; s.y=getIslandGroundHeight(X,Z); s.mode='look'; s.t=9; s.path=[{x:X+0.01,z:Z}]; s.pi=0; s.h=0; },25);
 const id2=setInterval(()=>{ if(state.riding!==v.id) return; const d=Math.hypot(state.botPos.x-s.x,state.botPos.z-s.z); near=Math.min(near,d); if(d<22){ slow=Math.min(slow,keloMotion.speed||0); if((keloMotion.speed||0)<0.1) stood+=0.2; P('d '+d.toFixed(1)+' v '+(keloMotion.speed||0).toFixed(1)+' '+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' she '+s.x.toFixed(1)+','+s.z.toFixed(1)+' '+s.mode+' "'+String(state.speechBubble).slice(0,40)); } if(${stay?0:1}&&hold&&stood>5){ hold=false; s.path=[{x:X+9,z:Z}]; s.pi=0; s.mode='walk'; P('SHE GOES'); } },200);
 const t0=T.now; const r=await driveVehicle(v,{x:330,z:-22},'A drive'); clearInterval(id); clearInterval(id2); return (r!==false&&Math.hypot(v.x-330,v.z+22)<10)+' '+r+' '+((T.now-t0)/1000).toFixed(0)+' s, nearest '+near.toFixed(1)+' slowest '+slow.toFixed(1)+' stood '+stood.toFixed(0)+' s'; })()`;
const O={}; 
for(const k of ['cow','hen']) for(const s of [0,1]) O['c:'+k+(s?' stays':' goes on')]={run:go(k,s),day:200,hour:10,prep:'farm'};
fs.writeFileSync(__dirname+'/cow.json',JSON.stringify(O));
