// Pictures of shoving off from the dock and coming home: node scripts/live-boat-dock.cjs 'A canoe' <out prefix>   (from a checkout with _site built)
const L=require('./perf-lib.cjs'),fs=require('fs'),path=require('path');
(async()=>{const [name,OUT]=process.argv.slice(2);const srv=await L.serve(path.resolve('_site')),{browser,page,errors}=await L.boot(srv,{level:'high',nodraw:true,clock:true,seed:7,settle:500,width:760,height:440});
await page.evaluate(async name=>{const wait=ms=>new Promise(q=>setTimeout(q,ms));decideNextAction=async()=>{};agendaTick=goalsTick=runAutonomousLifeTick=runFamiliarRoutineTick=agendaLifeTick=()=>false;noticeNewPlaces=async()=>false;tryActivity=async()=>false;
const cal=ensureCalendar();cal.epoch-=((11-worldNow().hour+24)%24)/24*WORLD_DAY_MS;cal.epoch-=((190-worldNow().dayOfYear+365)%365)*WORLD_DAY_MS;applyTimeOfDay();SEASON_SNOW.value=0;window.__warp=true;
for(let i=0,ok=0;i<400&&ok<3;i++){ok=keloIsFree()&&!state.isPracticing&&!state.isWalking&&!state.riding&&!vehDriveRunning?ok+1:0;await wait(300)}
for(const n of ['A rowboat','A canoe','A kayak']){state.belongings.push({name:n,category:'vehicle'});registerVehicle(n)}renderVehicles3D();await wait(6000);const v=state.vehicles.find(q=>q.name===name);const r=knowHowRule(name);if(r)state.knowHow[r.key]={at:Date.now()};
window.__v=v;window.__bay={x:v.x,z:v.z};window.__cam=new THREE.PerspectiveCamera(42,760/440,0.1,2000);
window.__stage=()=>{const p=state.botPos,b=__bay;if(!state.riding)return vehClimb?'over the side':p.z>DOCK_DECK.z0-1&&p.z<DOCK_DECK.z1?'on the boards':'';return boatShipped===__v.id?'oars in':'rowing'};
window.__res=null;goBoating('x',v).then(q=>__res='r '+q,e=>__res='ERR '+e.message)},name);
const snap=()=>page.evaluate(()=>{const c=__cam,b=__bay;c.position.set(b.x+9,6.2,b.z+7);c.lookAt(b.x+0.3,0.2,b.z+0.2);c.updateMatrixWorld();__nodraw=false;renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(null);renderer.render(scene,c);const u=renderer.domElement.toDataURL('image/jpeg',0.9);__nodraw=true;return u});
const pics=[];let was='',n=0,out=0;const t0=Date.now();
while(Date.now()-t0<900000){const s=await page.evaluate(()=>({st:__stage(),z:+state.botPos.z.toFixed(1),d:Math.hypot(state.botPos.x-__bay.x,state.botPos.z-__bay.z),res:__res,oar:(vehicleMeshes[__v.id].userData.rideOarIn)}));
if(s.res&&!s.st){console.log(s.res);break}if(s.d>9)out=1;n=s.st===was?n+1:0;const key=(out?'in ':'out ')+s.st;
if(s.st&&s.d<9&&(!pics.length||pics[pics.length-1].key!==key||Math.abs(pics[pics.length-1].z-s.z)>1.6)){pics.push({key,z:s.z,u:await snap()})}was=s.st;await page.evaluate(()=>new Promise(r=>setTimeout(r,120)))}
pics.forEach((p,i)=>fs.writeFileSync(`${OUT}-${String(i).padStart(2,'0')}.jpg`,Buffer.from(p.u.split(',')[1],'base64')));console.log(pics.map((p,i)=>i+' '+p.key+' z '+p.z).join('\n'));console.log('errors',errors.length,errors.slice(0,2).join('|'));await browser.close();srv.close()})().catch(e=>{console.error(e.message.slice(0,400));process.exit(1)});
