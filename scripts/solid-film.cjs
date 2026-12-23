// Pictures of a part of scripts/solid-check.cjs, on its clock: node scripts/solid-film.cjs <site> <out prefix> <part> "ox,oy,oz" <every ms> <from s> <to s>   (camera so far off him; then montage or ffmpeg)
const {chromium}=require('playwright'),fs=require('fs'),{serve}=require('./perf-lib.cjs'),{CLOCK}=require('./solid-check.cjs'),PARTS=require('./solid-parts.cjs');
(async()=>{const [,,site,out,part,off,every,a,z]=process.argv,P=PARTS[part],s=await serve(site),b=await chromium.launch(),p=await b.newPage({viewport:{width:640,height:400}}),U='http://127.0.0.1:'+s.address().port;
p.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
await p.route('**/*',r=>r.request().url().startsWith(U)?r.continue():r.fulfill({status:404,body:''}));
await p.addInitScript(CLOCK,P.seed||7);await p.addInitScript(()=>{const q=WebGL2RenderingContext.prototype;window.__gl={};for(const m of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){const f=q[m];q[m]=function(...x){if(window.__draw)return f.apply(this,x)}}});
await p.goto(U+'/index.html',{timeout:100000});
await p.evaluate('window.__play = '+P.play.toString()+'; 0');
const r=await p.evaluate(async({arg,play,off,every,a,z})=>{const C=window.__clock;await C.idle();window.alert=()=>{};shaderWarmFrame=()=>{};shaderWarmModel=async()=>null;if(typeof shaderWarmLink==='function')shaderWarmLink=()=>true;const RW=renderWorld;renderWorld=()=>{};decideNextAction=async()=>{};getStuckInSnow=()=>{};if(arg.day)ensureCalendar().startDayOfYear=arg.day;
let R=null;const held=()=>{state.isPracticing=true;if(typeof _busyStuckSince!=='undefined')_busyStuckSince=0};
while(C.now<60000){held();await C.go(50);if(!R&&typeof renderer!=='undefined'&&renderer){R=renderer.render.bind(renderer);renderer.render=()=>{renderer.info.render.frame++};renderer.compileAsync=async()=>{};renderer.compile=()=>new Set()}}
exploreCameraUpdate=()=>{const q=keloGroup.position;camera.position.set(q.x+6,q.y+7,q.z+9);controls.target.set(q.x,q.y+1,q.z);camera.lookAt(q.x,q.y+1,q.z);return true};
const wait=ms=>new Promise(r=>setTimeout(r,ms));let on=true,done=false;const S={step:''};const own=async f=>{state.isBusy=false;on=false;state.isPracticing=false;try{return await f()}finally{on=true}};const step=async(w,f)=>{S.step=w;return f()};
const f=window.__play;window.__solid=S;f({wait,step,own,arg,S}).then(()=>{done=true});const from=C.now,pics=[];let next=a*1000;const cam=new THREE.PerspectiveCamera(50,1.6,0.05,400);cam.layers.enableAll();
while(!done&&C.now-from<z*1000){if(on)held();await C.go(1000/30);if(C.now-from>=next){next+=every;const q=keloGroup.position;cam.position.set(q.x+off[0],q.y+off[1],q.z+off[2]);cam.lookAt(q.x,q.y+0.9,q.z);window.__draw=true;renderer.setRenderTarget(null);R(scene,cam);pics.push([((C.now-from)/1000).toFixed(1),renderer.domElement.toDataURL('image/jpeg',0.85)]);window.__draw=false}}
return pics},{arg:P.arg||{},play:P.play.toString(),off:off.split(',').map(Number),every:+every,a:+a,z:+z});
r.forEach(([t,d],i)=>fs.writeFileSync(`${out}-${String(i).padStart(3,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')));console.log(r.length,'pictures',r.map(x=>x[0]).join(' '));await b.close();s.close()})().catch(e=>{console.error(String(e).slice(0,500));process.exit(1)});
