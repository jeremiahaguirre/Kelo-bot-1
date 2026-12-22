state.isBusy=true;snowWalkFactor=()=>1;const out=[];
// uneven frames: the callback's timestamps; the longest step in one frame on a plain walk of 40 u
for(const [name,seq] of [['60 fps',[16.7]],['60 ms',[60]],['100 ms',[100]],['one 170 ms in 16.7',[...Array(20).fill(16.7),170]],['one 300 ms in 16.7',[...Array(20).fill(16.7),300]],['60 then 130',[60,60,60,130]]]){
 state.botPos={x:-20,z:-6};state.targetPos={x:-20,z:-6};await step(()=>false,1);state.targetPos={x:-52,z:-6};let i=0,mx=0,md=0,at=0,p={...state.botPos},d=keloGroup.position.clone(),sp=0,t0=vt,path=0;
 while(vt-t0<30000&&Math.hypot(state.botPos.x-state.targetPos.x,state.botPos.z-state.targetPos.z)>1){const ms=seq[i++%seq.length];await frame(ms);const q=state.botPos,g=keloGroup.position,a=Math.hypot(q.x-p.x,q.z-p.z)/1.6*100,b=Math.hypot(g.x-d.x,g.z-d.z)/1.6*100;if(a>mx){mx=a;at=ms}md=Math.max(md,b);sp=Math.max(sp,keloMotion.speed);path+=a;p={...q};d=g.clone();}
 out.push(`${name}: stored ${r1(mx)} cm (on a ${at} ms frame), drawn ${r1(md)} cm; top speed ${r1(sp)} u/s; ${r1((vt-t0)/1000)} s for ${r1(path/100)} m`);}
return out;
