// draws by machine and by mesh, one site: node census.cjs <site> <level> <ws1,ws3>
const path=require('path'),R='../../../scripts/perf-lib.cjs',{serve,boot}=require(R);
const [A,LEVEL='fast',FL='1,3']=process.argv.slice(2),fs=require('fs');
(async()=>{const srv=await serve(path.resolve(A)),s=await boot(srv,{level:LEVEL,nodraw:true,seed:7,settle:2000}),p=s.page;
const out={};
await p.evaluate(()=>{decideNextAction=async()=>{};agendaTick=goalsTick=runAutonomousLifeTick=runFamiliarRoutineTick=agendaLifeTick=()=>false;noticeNewPlaces=async()=>false;tryActivity=async()=>false;const cal=ensureCalendar();cal.epoch-=((12-worldNow().hour+24)%24)/24*WORLD_DAY_MS;applyTimeOfDay();});
for(const f of FL.split(',').map(Number)){
 await p.evaluate(async f=>{
  buildWorkshop3D();await new Promise(r=>setTimeout(r,1500));wsBuildQueued(Infinity);if(typeof ML_FILES!=='undefined')await Promise.all(Object.values(ML_FILES).map(q=>q.promise));
  state.isPracticing=true;state.isBusy=true;const S=workshopSite(),y=f===3?WS_F3:f===2?WS_F2:WS_F1,q=siteToWorld(S,f===3?-2.5:.3,f===3?0:2.5,y);
  state.botPos={x:q.x,z:q.z};state.targetPos={...state.botPos};
  window.__sit=()=>{_busyStuckSince=0;Object.assign(indoorTrip,{active:true,site:S,pos:{...q},rotY:Math.PI,path:null,pose:null,cutLevel:f-1});workshopTrip.active=true;workshopTrip.floor=f;};
  window.__sit();clearInterval(window.__iv);window.__iv=setInterval(window.__sit,200);
  const a=wsGroup.localToWorld(new THREE.Vector3(f===3?0:.3,y+2.6,f===3?4.5:7)),b=wsGroup.localToWorld(new THREE.Vector3(f===3?-4:.3,y+1.1,f===3?-4.5:0));
  exploreCameraUpdate=()=>{camera.position.copy(a);controls.target.copy(b);camera.lookAt(b);return true;};
 },f);
 await p.waitForTimeout(+(process.env.SETTLE||25000));
 out[f]=await p.evaluate(async()=>{
  const own=new Map();Object.entries(wsModels).forEach(([k,m])=>own.set(m,k));if(typeof wnModels!=='undefined')Object.entries(wnModels).forEach(([k,m])=>m&&own.set(m,'N:'+k));
  const cnt={},nm={};let on=true,frames=0;const o=renderer.renderBufferDirect;
  renderer.renderBufferDirect=function(cam,sc,g,mat,ob,gr){if(on){let a=ob,k=null;while(a){if(own.has(a)){k=own.get(a);break;}a=a.parent;}const sh=mat.isMeshDepthMaterial||mat.isMeshDistanceMaterial||(typeof chunkShadowPhase!=='undefined'&&chunkShadowPhase);let top=ob;while(top.parent&&top.parent!==scene)top=top.parent;let g2=ob;while(g2.parent&&!g2.name)g2=g2.parent;const key=k||('*'+(top.name||top.type+'>'+(g2.name||'?')));const c=cnt[key]||(cnt[key]=[0,0]);c[sh?1:0]++;const n=(k||key)+' '+(ob.name||ob.type)+(sh?' SH':'')+' '+(mat.name||mat.userData.surfaceKey||mat.type)+(ob.layers.mask!==1?' L'+ob.layers.mask:'');nm[n]=(nm[n]||0)+1;}return o.apply(this,arguments);};
  const an=animateDiorama;animateDiorama=function(...a){frames++;return an.apply(this,a);};
  await new Promise(r=>setTimeout(r,4000));on=false;renderer.renderBufferDirect=o;animateDiorama=an;
  for(const k in cnt)cnt[k]=cnt[k].map(v=>+(v/frames).toFixed(1));for(const k in nm)nm[k]=+(nm[k]/frames).toFixed(1);
  return {frames,cnt,nm};});
}
fs.writeFileSync(process.env.OUT,JSON.stringify(out));
for(const f in out){const c=out[f].cnt,e=Object.entries(c).sort((a,b)=>b[1][0]+b[1][1]-a[1][0]-a[1][1]);const t=[0,0];e.forEach(([,v])=>{t[0]+=v[0];t[1]+=v[1];});console.log('floor',f,'frames',out[f].frames,'total',t.map(v=>v.toFixed(0)).join('+'),e.slice(0,40).map(([k,v])=>k+' '+v.join('+')).join(', '));}
console.log('errors',s.errors.length);await s.browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
