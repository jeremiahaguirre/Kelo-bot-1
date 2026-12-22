// A pushed tool wheeled home from the Post Office, or from where it was let go close to the Workshop's west wall (BUG-112): what its outline touches, the palms, the longest think.
// NODE_PATH=$(npm root -g) node scripts/item-probes/pushwall.cjs _site 8990 barrow|compactor|roller post|wall [warp]
const {boot}=require('./boot.cjs');const [,,ROOT,PORT,KEY,FROM,WARP='2']=process.argv;
(async()=>{const g=await boot({root:ROOT,port:+PORT,w:160,h:100});
const r=await g.page.evaluate(async({KEY,FROM,WARP})=>{window.decideNextAction=async()=>{};window.keloExploreToDiscover=()=>false;window.renderWorld=()=>{};window.doWhenFree=()=>true;
 const next=()=>new Promise(r=>requestAnimationFrame(r)),T0=performance.now(),free=()=>keloIsFree()&&!state.isBusy&&!state.isBuilding&&!state.isPracticing;__warp(8);while(!free()&&performance.now()-T0<320000)await next();if(!free())return'never free';
 state.belongings.push({name:{barrow:'A wheelbarrow',compactor:'A plate compactor',roller:'A walk-behind road roller'}[KEY],at:Date.now()});const M=pushTools[KEY],T=M.tool,reach=T.hold+T.long*1.6;
 const P=FROM==='post'?{at:'post',...PUSH_POST[KEY]}:{at:'yard',x:20.8-1.3-T.long*1.6+.6,z:-13,ry:Math.PI/2};state.pushTools={[KEY]:P};pushSync(KEY);while(!M.model)await next();
 state.botPos=FROM==='post'?{x:23.1,z:5.4}:{x:P.x-Math.sin(P.ry)*3,z:P.z-Math.cos(P.ry)*3};state.targetPos={...state.botPos};await next();__warp(+WARP);
 let done=false,ok;(async()=>{try{ok=await pushToolsHome()}catch(e){ok='ERR '+e.stack}done=true})();const Q={n:0,off:0,step:0,back:0,none:0,hit:{}},w=T.wide/2*1.6,v=new THREE.Vector3(),t0=performance.now();let was=null,slow=0;
 const old=pushRouteStep;window.pushRouteStep=(...a)=>{const t=performance.now(),r=old(...a);slow=Math.max(slow,(performance.now()-t)/__warpK());return r};
 while(!done&&performance.now()-t0<200000){await next();if(!M.held)continue;Q.n++;if(pushRoute&&pushRoute.none)Q.none++;if(keloMotion.back)Q.back++;const G=pushGrips(M);keloGroup.updateMatrixWorld(true);
  Q.off=Math.max(Q.off,Math.max(keloGroup.localToWorld(keloPalmLocal(keloLeftHand,v)).distanceTo(G.l),keloGroup.localToWorld(keloPalmLocal(keloRightHand,v)).distanceTo(G.r))/1.6*100);
  if(was)Q.step=Math.max(Q.step,M.group.position.distanceTo(was)/1.6*100);was=M.group.position.clone();const p=pushSpotOf(M),s=Math.sin(p.ry),c=Math.cos(p.ry);
  for(let k=0;k<=10;k++)for(const e of[-w,0,w]){const d=T.long*1.6*k/10,x=p.x+s*d+c*e,z=p.z+c*d-s*e;for(const o of worldObstacles){const d=obstacleProbe(o,x,z).d;if(d<-.01){const n=(Object.keys(o).filter(q=>typeof o[q]==='string'||o[q]===true).map(q=>q+':'+o[q]).join()||'?')+'@'+o.x.toFixed(1)+','+o.z.toFixed(1);Q.hit[n]=Math.min(Q.hit[n]||0,+(d/1.6*100).toFixed(0))}}}}
 return `home ${ok}${done?'':' NOT DONE '+state.moodTitle} in ${((performance.now()-t0)/1000)|0} s | ${Q.n} frames, backing ${Q.back}, no route ${Q.none} | palms ${Q.off.toFixed(1)} cm | biggest step ${Q.step.toFixed(0)} cm | longest think ${slow.toFixed(0)} ms | touches ${JSON.stringify(Q.hit)} | ${JSON.stringify(state.pushTools)}`},{KEY,FROM,WARP});
console.log(KEY,FROM,r,'| errors',g.errors.length,g.errors[0]||'');await g.close()})().catch(e=>{console.log(KEY,FROM,e.message);process.exit(1)});
