// A building step played live to its end, his hands and pictures: node scripts/live-build-step.cjs <out prefix> <plan> <verb> <n-th> <s between pictures> <pictures>
// (SITE=<dir> PACE=0.12 the step's time cut, MAX=<s>; even pictures from his eyes, odd ones beside him; free will paused, that one step alone)
const path=require('path'),fs=require('fs'),R=path.join(__dirname,'..')+'/';const {serve,boot}=require(R+'scripts/perf-lib.cjs');
const [OUT,KEY='ultralight',VERB='notch',NTH='0',EVERY='6',N='9']=process.argv.slice(2);
(async()=>{const srv=await serve(path.resolve(R,process.env.SITE||'_site')),{browser,page,errors}=await boot(srv,{level:'high',nodraw:true,clock:true,seed:7,settle:500,width:800,height:500});
page.on('console',m=>{if(m.type()==='warning'||m.type()==='error'){const t=m.text();if(/weld|bench|glass|assembly|undefined/i.test(t))console.log('W',t.slice(0,300))}});
if(process.env.TRY)await page.evaluate(process.env.TRY);   // (TRY=<code>: a value to try, without a build)
await page.evaluate(async([KEY,VERB,NTH,PACE])=>{decideNextAction=async()=>{};agendaTick=goalsTick=runAutonomousLifeTick=runFamiliarRoutineTick=agendaLifeTick=()=>false;noticeNewPlaces=async()=>false;tryActivity=async()=>false;freeQueue.length=0;const wait=ms=>new Promise(q=>setTimeout(q,ms));buildWorkshop3D();buildWorkBench3D();
const cal=ensureCalendar();cal.epoch-=((12-worldNow().hour+24)%24)/24*WORLD_DAY_MS;cal.epoch-=((190-worldNow().dayOfYear+365)%365)*WORLD_DAY_MS;applyTimeOfDay();window.__warp=true;for(let i=0,ok=0;i<400&&ok<3;i++){ok=keloIsFree()&&!state.isPracticing&&!state.isWalking&&!vehDriveRunning&&!state.riding?ok+1:0;await wait(300)}
const bom=bomFromTemplate(KEY),all=bom.subs.flatMap(s=>s.steps.map(q=>[s,q])).filter(([,q])=>q.verb===VERB),[sub,step]=all[+NTH];sub.steps=[{...step}];sub.lines.forEach(l=>{l.got=l.qty;l.stepAt=0});sub.stepsDone=0;
const p={id:'build-t',target:KEY,status:'gathering',startedAt:Date.now(),bom,readings:[],tests:{},parcels:0,site:null,cleared:true};state.buildProjects=[p];siteFor(p);window.__p=p;subReadiness=()=>({ok:true});nextSubToBuild=()=>sub;foundationNeedsPour=()=>false;foundationCuring=()=>null;subToolsMissing=()=>[];clearAirfield=async()=>true;workshopWalkOut=async()=>true;
const ws=stepWorkSpot(p,sub,step),at={x:ws.pos.x-1.3,z:ws.pos.z+1.2};const put=()=>{setCarriedObject(null);state.botPos={...at};state.targetPos={...at};keloSimSnap()};
ASSEMBLY_PACE=PACE;window.__res=null;window.__sub=sub;window.__h=[];window.__jump=[];const palm=h=>h.localToWorld(new THREE.Vector3(0,-KELO_PALM,0));let lt=null,lp=null,last=performance.now(),d0=0;
const Rn=renderer.render.bind(renderer);renderer.render=(sc,cam)=>{if(sc===scene){const now=performance.now(),d1=(now-last)/1000,dt=Math.max(d1,d0);d0=d1;last=now;const J=metalReachNow||benchJob;if(J&&(J===metalReachNow||J.held)&&keloIK.reachW>0.95){const q=J.hands();if(q){const a=palm(keloLeftHand),c=palm(keloRightHand),cm=Math.min(Math.max(a.distanceTo(q.l),c.distanceTo(q.r)),Math.max(a.distanceTo(q.r),c.distanceTo(q.l)))/0.016;__h.push([+cm.toFixed(1),J.phase??(J===metalReachNow?'glasses':'-'),J.live?1:0,J.sw?'sw':'',+((performance.now()-(J.t0||0))/1000).toFixed(1),...[keloLeftHand,keloRightHand].map((h,i)=>+(Math.min(...[q.l,q.r].map(z=>palm(h).distanceTo(z)))/0.016).toFixed(0)),+(J.leanNow||0).toFixed(2),+(keloIK.rideLean||0).toFixed(2)]);}}
 const n=benchJob&&benchJob.tool?benchJob.tool.getWorldPosition(new THREE.Vector3()):null;if(n&&lt&&n.distanceTo(lt)>Math.max(0.15,4*dt))__jump.push(['tool',+n.distanceTo(lt).toFixed(2),+dt.toFixed(3)]);lt=n;}return Rn(sc,cam)};
(async()=>{let r=false;for(let n=0;n<60&&r===false&&!sub.stepsDone;n++){while(!keloIsFree()||state.isPracticing||state.riding||vehDriveRunning)await wait(500);put();await wait(100);r=await buildNextSubAssembly(p.id);await wait(500)}return r})().then(r=>{__res=r},e=>{__res='error '+e.stack.slice(0,400)})},[KEY,VERB,NTH,+(process.env.PACE||1)]);
const urls=[];let n=0,t=0,prev='';const T0=Date.now();
while(Date.now()-T0<+(process.env.MAX||75)*1000){const s=await page.evaluate(()=>({m:state.moodTitle,say:state.speechBubble,pl:currentPlaceLabel(),k:benchJob&&benchJob.held?benchJob.kind+(benchJob.live?' live':''):weldRig.active?'weld':'',c:carriedObject?1:0,at:[+state.botPos.x.toFixed(2),+state.botPos.z.toFixed(2)],r:__res,n:performance.now()}));
 const key=[s.m,s.pl,s.k].join('|');if(key!==prev){prev=key;console.log(Math.round((Date.now()-T0)/1000)+'s',key,'|',(s.say||'').slice(0,110),s.at.join(','),'c'+s.c)}
 if(s.r!==null){console.log('result',s.r);break}
 if((s.k||process.env.ANY)&&n<+N&&s.n-t>+EVERY*1000){t=s.n;n++;urls.push(await page.evaluate(()=>{const k=keloGroup.position,r=camera.clone(),f=keloGroup.rotation.y;r.near=0.05;r.fov=55;r.aspect=1.6;const a=+(window.__ang||(Math.PI-0.75));r.position.set(k.x+Math.sin(f+a)*2.7,k.y+2.35,k.z+Math.cos(f+a)*2.7);
  r.lookAt(k.x+Math.sin(f)*0.6,k.y+1.35,k.z+Math.cos(f)*0.6);window.__e=!window.__e;if(window.__e){const h=keloHead.getWorldPosition(new THREE.Vector3());r.fov=62;r.position.set(h.x+Math.sin(f)*0.1,h.y+0.5,h.z+Math.cos(f)*0.1);r.lookAt(k.x+Math.sin(f)*0.95,k.y+1.1,k.z+Math.cos(f)*0.95);keloHead.visible=false}r.updateProjectionMatrix();r.updateMatrixWorld();const was=__nodraw;__nodraw=false;renderer.render(scene,r);const u=renderer.domElement.toDataURL('image/jpeg',0.85);__nodraw=was;keloHead.visible=true;return u}))}
 await page.waitForTimeout(150)}
const h=await page.evaluate(()=>({h:__h,j:__jump}));const by={};h.h.forEach(x=>{const k=x[1]+' live'+x[2]+(x[3]?' sw':'');(by[k]=by[k]||[]).push(x[0])});Object.entries(by).forEach(([k,a])=>{a.sort((x,y)=>x-y);console.log('hands',k,a.length,'med',a[a.length>>1],'max',a[a.length-1])});
console.log('over 14 cm [cm, phase, live, change, s into the step, left cm, right cm, lean, reach lean]',JSON.stringify(h.h.filter(x=>x[0]>14&&x[1]!=='glasses').slice(0,30)));
console.log('jumps',JSON.stringify(h.j.slice(0,5)),'errors',errors.length,errors.slice(0,3).join(' | '));
urls.forEach((u,i)=>fs.writeFileSync(`${OUT}-${i}.jpg`,Buffer.from(u.split(',')[1],'base64')));await browser.close();srv.close();
const {execSync}=require('child_process');if(urls.length)execSync(`python3 -c "
from PIL import Image
a=[Image.open('${OUT}-%d.jpg'%i).resize((640,400)) for i in range(${urls.length})]
o=Image.new('RGB',(1920,400*((len(a)+2)//3)))
for i,x in enumerate(a):o.paste(x,(640*(i%3),400*(i//3)))
o.save('${OUT}.jpg')"`)})().catch(e=>{console.error(e);process.exit(1)});
