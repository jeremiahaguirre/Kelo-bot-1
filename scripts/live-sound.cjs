// The world's sounds in the real game (built site): what plays, how loud (dBFS RMS, peak), and that it stops.
//   npm run build:site && node scripts/live-sound.cjs
const path = require('path'), R = path.join(__dirname, '..'), { serve, boot, holdArea } = require('./perf-lib.cjs');
const out={};(async()=>{const srv=await serve(R+'/_site');const {browser,page,errors}=await boot(srv,{level:'balanced',nodraw:true,width:640,height:360,settle:1000});
const warns=[];page.on('console',m=>{if(/sound:/.test(m.text()))warns.push(m.text())});
await page.mouse.click(300,20);await page.waitForTimeout(500);
out.ctx=await page.evaluate(()=>({st:pastimeAudio&&pastimeAudio.state,mut:state.soundMuted,bad:[...sndS.bad],boxes:lookRoof.boxes.size}));
await page.evaluate(()=>{window.__an=pastimeAudio.createAnalyser();__an.fftSize=32768;pastimeAudio._keloOut.connect(__an);window.__lv=()=>{const b=new Float32Array(32768);__an.getFloatTimeDomainData(b);let s=0,p=0;for(const v of b){s+=v*v;p=Math.max(p,Math.abs(v))}return [+(10*Math.log10(s/b.length+1e-12)).toFixed(1),+(20*Math.log10(p+1e-6)).toFixed(1)]};window.__hits=[];const kb=keloSound;keloSound=(k,...a)=>{const r=kb(k,...a);__hits.push(k+(r?'':'-'));return r};window.__on=()=>sndS.loops.filter(v=>v.who).map(v=>v.kind).sort().join()});

const look=async(n,ms=2500)=>{out[n]=await page.evaluate(async ms=>{__hits.length=0;const seen=new Set();let hi=-99,pk=-99;const t0=performance.now();while(performance.now()-t0<ms){await new Promise(r=>setTimeout(r,150));__on().split(',').forEach(k=>k&&seen.add(k));const l=__lv();hi=Math.max(hi,l[0]);pk=Math.max(pk,l[1])}return{lv:[hi,pk],on:[...seen].join(),hits:[...new Set(__hits)].join(),room:Boolean(sndS.ear.room),bad:[...sndS.bad]}},ms)};
await look('home');
await holdArea(page,'quarry');await page.evaluate(()=>{state.quarry=state.quarry||{};state.quarry.crush={until:Date.now()+1e6};Object.assign(__hold,{x:SITE.quarry.crusher.x,z:SITE.quarry.crusher.z,dist:12})});await look('crusher at work',3500);
await page.evaluate(()=>blastEffect({x:__hold.x+10,z:__hold.z}));await look('blast');
await page.evaluate(()=>{state.quarry.crush.until=0});await page.waitForTimeout(3000);await look('crusher stopped',1500);
out.veh=await page.evaluate(()=>state.vehicles.map(v=>v.name+':'+JSON.stringify(sndVehKind(v))).join(' | ').slice(0,900));
await page.evaluate(()=>{const v=state.vehicles[0];if(v){const m=vehicleMeshes[v.id];state.riding=v.id;Object.assign(__hold,{x:m.position.x,z:m.position.z,dist:8})}});await look('sitting in the first vehicle');
await page.evaluate(()=>{state.riding=null;const near=d=>{const q=d.host.localToWorld(new THREE.Vector3(d.along==='x'?d.c:d.p,1,d.along==='x'?d.p:d.c));return Math.hypot(q.x-WORKSHOP_SITE.x,q.z-WORKSHOP_SITE.z)};const d=WS_DOOR_LIST.filter(d=>d.kind==='roll').sort((a,b)=>near(a)-near(b))[0];const p=new THREE.Vector3(d.c,1,d.p);if(d.along!=='x')p.set(d.p,1,d.c);d.host.localToWorld(p);Object.assign(__hold,{x:p.x,z:p.z,dist:6});window.__iv=setInterval(()=>{d.seenAt=performance.now()},100)});await look('roll door opens',5000);
await page.evaluate(()=>clearInterval(__iv));await look('roll door closes',9000);
await page.evaluate(()=>{state.isBusy=true;state.microPose='digging';const P=keloGroup.position;Object.assign(__hold,{x:P.x,z:P.z,dist:6})});await look('digging pose',5000);out.clip=await page.evaluate(()=>keloClip.cur&&keloClip.cur.clip.name);
await page.evaluate(()=>{state.microPose='normal';state.isBusy=false;setSoundMuted(true)});await page.waitForTimeout(700);out.muted=await page.evaluate(()=>[pastimeAudio.state]);
await page.evaluate(()=>setSoundMuted(false));
await holdArea(page,'la');await page.waitForFunction(()=>laWorld&&laWorld.crowd&&laWorld.crowd.people&&laWorld.crowd.people[0],null,{timeout:25000,polling:300}).catch(()=>{});
await page.evaluate(()=>{const c=laWorld.traffic.cars;window.__iv2=setInterval(()=>{const k=c.reduce((a,b)=>Math.abs(b.v||0)>Math.abs(a.v||0)?b:a);Object.assign(__hold,{x:LA_ORIGIN.x+k.pos.x,z:LA_ORIGIN.z+k.pos.z,dist:8})},100)});await look('LA street',5000);
await page.evaluate(()=>{clearInterval(__iv2);const q=laPierPt(laWorld.coaster.cars[0].position);Object.assign(__hold,{x:LA_ORIGIN.x+q.x,z:LA_ORIGIN.z+q.z,dist:15})});await look('LA pier',5000);
out.nodesFixed=await page.evaluate(()=>[sndS.loops.length,sndS.hits.length,sndS.live.size]);
out.errors=errors.slice(0,5);out.warns=warns;console.log(JSON.stringify(out).replace(/"([a-zA-Z ]+)":\{/g,'\n$1: {'));await browser.close();srv.close();})().catch(e=>{console.log(JSON.stringify(out),'ERR',e.message.slice(0,600));process.exit(1)});
