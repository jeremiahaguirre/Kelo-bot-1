// node bench.cjs <rounds> <skin> <dir...> : stages of the start, in turns, one browser at a time, fresh each
const path=require('path');const {serve}=require('../../../scripts/perf-lib.cjs');const {chromium}=require('playwright');
(async()=>{const N=+process.argv[2],skin=process.argv[3],D=process.argv.slice(4),R={};
for(let r=0;r<N;r++)for(const d of (r%2?D.slice().reverse():D)){const srv=await serve(path.resolve(d)),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),p=await(await b.newContext({viewport:{width:320,height:240}})).newPage();
await p.route('**/*',q=>(!q.request().url().startsWith(base)?q.fulfill({status:404,body:''}):q.continue()));
await p.addInitScript(s=>{try{localStorage.setItem('kelo-graphics','high');if(s!=='-'){const t=setInterval(()=>{if(typeof keloEquippedSkinId==='function'&&!keloEquippedSkinId.w){const w=()=>s;w.w=1;window.keloEquippedSkinId=w}},0);setTimeout(()=>clearInterval(t),20000)}}catch(e){}},skin);
await p.goto(base+'/index.html',{waitUntil:'commit'});
const T=await p.evaluate(()=>new Promise(ok=>{const T={},N=()=>Math.round(performance.now());
const look=()=>{try{const F=shaderWarmFirst;if(F.t0){T.hold=T.hold||Math.round(F.t0);if(F.frames<0)T.settled=T.settled||N();
const q=(typeof buildingModelQueue!=='undefined'?buildingModelQueue.length+buildingModelLoading:0)+(typeof realModelQueue!=='undefined'?realModelQueue.length+realModelLoading:0)+(typeof keloSkinWaiting==='function'&&keloSkinWaiting(performance.now()-F.t0)?1:0);
if(T.settled&&!q)T.modelsIn=T.modelsIn||N();const P=renderer.info.programs;
if(T.modelsIn&&P.every(x=>shaderWarmLinked.has(x)))T.linked=T.linked||N();
if(!F.hold){T.first=N();T.skin=typeof keloSkinBuilt!=='undefined'&&keloSkinBuilt?keloSkinBuilt.skin:'?';T.progs=P.length;T.left=P.filter(x=>!shaderWarmLinked.has(x)).length;T.pics=shaderWarmPictures.queue.length;T.models=performance.getEntriesByType('resource').filter(e=>/\.glb/.test(e.name)).length;return ok(T)}}}catch(e){T.err=String(e).slice(0,80)}setTimeout(look,10)};look()}));
await b.close();srv.close();(R[d]=R[d]||[]).push(T);}
const mid=a=>{a=a.filter(x=>x!==undefined).sort((x,y)=>x-y);return a.length?a[a.length>>1]:'-'};
for(const d of D){const k=['hold','settled','modelsIn','linked','first','progs','left','pics','models'];console.log(d.padEnd(12),k.map(x=>x+' '+mid(R[d].map(t=>t[x]))).join('  '),' '+R[d][0].skin+' | first',R[d].map(t=>t.first).join())}
})().catch(e=>{console.error(e);process.exit(1)});
