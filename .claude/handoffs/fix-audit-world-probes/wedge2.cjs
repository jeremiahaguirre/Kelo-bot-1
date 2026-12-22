module.exports=async({p,log})=>{await p.evaluate(()=>{state.knowsSnow=true;const b=worldNow;worldNow=()=>Object.assign({},b(),{season:'Summer',hour:12,isNight:false,dayOfYear:200});decideNextAction=async()=>{};runAutonomousLifeTick=()=>{};needsTick=()=>{};renderWorld=()=>{};});
 await p.waitForFunction(()=>keloIsFree(),null,{timeout:120000}).catch(()=>log('not free'));
 log(await p.evaluate(async()=>{const X=-14.25,Z=-12.57,out={};
  out.other=worldObstacles.filter(o=>obstacleProbe(o,-15.5,Z).d<2.2&&Math.abs(o.x+13.7)>0.01).map(o=>[+o.x.toFixed(2),+o.z.toFixed(2),o.r&&+o.r.toFixed(2),o.hw&&+o.hw.toFixed(2),o.hd&&+o.hd.toFixed(2)]);
  const goals=[[0,-8],[-20,-8],[-14.25,-17],[4,-7]];
  const go=async tag=>{obstacleVersion++;const r={};for(const [gx,gz] of goals){currentPathPartial=false;const path=findPath({x:X,z:Z},{x:gx,z:gz});r[gx+','+gz]=[path.length,currentPathPartial];}
   state.botPos.x=X;state.botPos.z=Z;state.targetPos={x:-20,z:-8};const t=performance.now();const ok=await waitForArrival(20000);r.walk=[ok,Math.round((performance.now()-t)/1000),+Math.hypot(state.botPos.x+20,state.botPos.z+8).toFixed(1),state.walkBlocked&&state.walkBlocked.why];out[tag]=r;};
  await go('plain');
  for(const [n,o] of [['bush 1.4 W',{x:-15.6,z:Z,r:0.75}],['bushes W and SW',[{x:-15.55,z:-12.9,r:0.75},{x:-15.2,z:-11.4,r:0.75}]]]){const l=[].concat(o);l.forEach(q=>worldObstacles.push(q));await go(n);l.forEach(q=>worldObstacles.splice(worldObstacles.indexOf(q),1));}
  return out;}));};
