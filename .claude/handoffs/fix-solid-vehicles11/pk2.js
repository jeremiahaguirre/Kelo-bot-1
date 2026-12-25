const o=[];const ll=state.vehicles.find(q=>q.kind==='lowloader');const LOOK=LL_WAY_LOOKS;
const go=async(from,goal)=>{let d=0,r;const room=articRoom(ll,from,[goal]);const t=C.real();articInSlices(articWayJob(ll,LL_ARTIC,from,goal,[goal],room,undefined,LOOK)).then(q=>{r=q;d=1},e=>{r=String(e.stack);d=1});while(!d)await C.go(33);return (Array.isArray(r)?(r.dense?r.dense.length:0):r)+'u/'+(C.real()-t).toFixed(0);};
const hs=[];for(let x=-60;x<=0;x+=10)hs.push(x+':'+[-112,-120,-130,-140,-150].map(z=>getAnalyticalGroundHeight(x,z).toFixed(2)).join(','));o.push(hs.join(' '));
for(const [x,z,r] of [[-40,-134,0],[-45,-140,0],[-30,-134,Math.PI],[-60,-136,0]]){const from={x,z,h:r+Math.PI/2,straight:true};const fx=Math.cos(r),fz=-Math.sin(r);
o.push([x,z,r.toFixed(2)]+' out east '+await go(from,{x:30,z:-107,h:Math.PI/2})+' west '+await go(from,{x:-85,z:-147,h:-Math.PI/2})+' | in from east '+await go({x:30,z:-107,h:-Math.PI/2,straight:true},{x:x-fx*LL_RUN_IN,z:z-fz*LL_RUN_IN,h:r+Math.PI/2})+' west '+await go({x:-85,z:-147,h:Math.PI/2,straight:true},{x:x-fx*LL_RUN_IN,z:z-fz*LL_RUN_IN,h:r+Math.PI/2}));}
return o.join('\n');
