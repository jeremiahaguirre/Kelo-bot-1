const fs=require('fs'), O=JSON.parse(fs.readFileSync(__dirname+'/bal.json')); let r=O['b:bal'].run;
// the squares as they were with the baler standing in its place, put back once it hangs on the tractor
r=r.replace("farmBusy='mixed';","{ const c=farmImplParkSpot('baler'); vsLookAt([c],24); P('spot '+c.x.toFixed(1)+','+c.z.toFixed(1)); } const old=new Map(); const c0=farmImplParkSpot('baler'); for(const [k,T] of vsMap.tiles) if(Math.hypot(T.i*8+4-c0.x,T.j*8+4-c0.z)<24) old.set(k,{...T}); farmBusy='mixed';");
r=r.slice(0,r.indexOf(" for(const hh of"))+` const stale=()=>{ let n=0; old.forEach((T,k)=>{ const N=vsMap.tiles.get(k); if(N&&N.sign!==T.sign){ n++; vsMap.tiles.set(k,{...T,at:performance.now()+1e7}); for(const b in vsNearG) vsNearG[b].todo.add(k); } }); vsMap.ask.length=0; vsMap.job=null; return n; };
 await ask('fresh',[341.4,-22,Math.PI/2],leads[0],2,null); const ask0=farmStandStill; farmStandStill=async function(){ const q=await ask0.apply(this,arguments); P('stale squares '+stale()); return q; }; await ask('stale',[341.4,-22,Math.PI/2],leads[0],2,null); return 'done'; })()`;
fs.writeFileSync(__dirname+'/stale.json',JSON.stringify({'b:stale':{...O['b:bal'],run:r}}));
