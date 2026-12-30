const fs=require('fs');
const go=(x,z,rot,blind)=>`(async()=>{ const T=__clock,v=state.vehicles.find(q=>q.name===FARM_MACHINES.truck.ask); v.fuel=100; Object.assign(v,{x:${x},z:${z},rotY:${rot}}); renderVehicles3D(); __put(${x},${z}+7); await wait(2500);
 if(${blind}){ const n=drvNote; let done=0; drvNote=function(w,e){ if(w==='route'&&!done){ done=1; for(const [q,T] of vsMap.tiles) if(T.i*8<-10&&T.i*8>-90&&T.j*8>-50&&T.j*8<30) vsMap.tiles.delete(q); for(const b in vsNearG) delete vsNearG[b]; vsMap.ask.length=0; vsMap.asked=performance.now()+4000; vsMap.job=null; console.log('PROG BLIND'); } return n.apply(this,arguments); }; }
 const t0=T.now; let done=0; returnVehicleHome(v).then(r=>{done=1;}); while(!done&&!(v.x>0||state.riding&&state.botPos.x>0)&&T.now-t0<110000) await wait(500); return (state.botPos.x>0)+' away from it '+((T.now-t0)/1000).toFixed(0)+' s'; })()`;
const O={},P=[[-57.9,-10.1,-2.79],[-57.7,-9.9,-2.76],[-58,-10,-2.82],[-57.6,-10.2,-2.79]]; for(const b of [1,0]) P.forEach((p,i)=>O['ho:'+(b?'blind':'seen')+i]={run:go(...p,b),day:200,hour:9,prep:'farm'});
fs.writeFileSync(__dirname+'/ho.json',JSON.stringify(O));
