for(let i=0;i<200&&!keloIsFree();i++)await wait(200); Object.assign(state,{hydration:100,fullness:100,health:100,sleptAt:Date.now()}); setInterval(()=>{state.isPracticing=true;},33); await wait(1000); const note=(k,o)=>window.__notes.push('HOLE '+k+' '+JSON.stringify(o));
const s={id:'dig-t',x:80.5,z:-35,depth:1.6,dirt:2.56,finds:[],startedAt:Date.now(),pile:pileSideFor(80.5,-35)||undefined};state.digSites.unshift(s);refreshTerrainAround(s.x,s.z,1.6+s.depth*0.45);updateDirtPile3D(s);
note('site',{pile:pileOffset(s),shape:pileShape(s),blockedHole:pointBlocked(80.5,-35,{x:999,z:999}),blockedPile:pointBlocked(pileOffset(s).x,pileOffset(s).z,{x:999,z:999})});
const P=pileOffset(s);
for(const [a,b] of [[[72,-35],[92,-35]],[[92,-34.6],[72,-35.3]],[[P.x,P.z-9],[P.x,P.z+9]],[[72,-36],[92,-34.2]]]){put(a[0],a[1]);await wait(1200);let last=null,mx=0,at=null,minH=9,minP=9,n=0;const T=setInterval(()=>{const q=keloGroup.position;const dh=Math.hypot(q.x-s.x,q.z-s.z);minH=Math.min(minH,dh);minP=Math.min(minP,Math.hypot(q.x-P.x,q.z-P.z));if(last){const dy=q.y-last.y;if(Math.abs(dy)>Math.abs(mx)){mx=dy;at=[+q.x.toFixed(1),+q.z.toFixed(1),+Math.hypot(q.x-last.x,q.z-last.z).toFixed(2)];}}last={x:q.x,y:q.y,z:q.z};n++;},33);
const ok=await Promise.race([walkThere({x:b[0],z:b[1]},'there'),wait(20000).then(()=>'time')]);clearInterval(T);note('walk',{a,b,ok,maxStep:+mx.toFixed(2),at,nearHole:+minH.toFixed(2),nearPile:+minP.toFixed(2)});}
// out of it when he stands in it, into it when he goes to dig, and a way with holes all round him: through them
put(s.x-0.9,s.z); await wait(1200); note('out of it',await Promise.race([walkThere({x:92,z:-35},'there'),wait(20000).then(()=>'time')]));
note('to dig',[await Promise.race([walkThere({x:s.x-0.9,z:s.z},'the dig'),wait(20000).then(()=>'time')]),+Math.hypot(state.botPos.x-s.x+0.9,state.botPos.z-s.z).toFixed(2)]);
put(60,-35); await wait(500); const ring=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2;ring.push({id:'r'+i,x:85+Math.cos(a)*6,z:-45+Math.sin(a)*6,depth:1.6,dirt:0,finds:[],pile:{dx:0,dz:0}});} state.digSites.unshift(...ring); await wait(300);
note('ring',[await Promise.race([walkThere({x:85,z:-45},'the middle'),wait(40000).then(()=>'time')]),+Math.hypot(state.botPos.x-85,state.botPos.z+45).toFixed(2)]);
return 1;
