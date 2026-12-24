const path=require('path');const {serve}=require('../../../scripts/perf-lib.cjs');const {chromium}=require('playwright');
(async()=>{const srv=await serve(path.resolve(process.argv[2])),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),p=await(await b.newContext({viewport:{width:320,height:240}})).newPage();
await p.route('**/*',q=>(!q.request().url().startsWith(base)?q.fulfill({status:404,body:''}):q.continue()));
await p.addInitScript(()=>{try{localStorage.setItem('kelo-graphics','high')}catch(e){}});
await p.goto(base+'/index.html',{waitUntil:'commit'});
const r=await p.evaluate(()=>new Promise(ok=>{const T={},N=()=>Math.round(performance.now()),W=[];let last=-1;
const look=()=>{try{const F=shaderWarmFirst;if(F.t0){T.hold=T.hold||N();if(F.frames<0)T.settled=T.settled||N();
const q=[typeof buildingModelQueue!=='undefined'?buildingModelQueue.length+buildingModelLoading:0,typeof realModelQueue!=='undefined'?realModelQueue.length+realModelLoading:0,typeof keloSkinWaiting==='function'&&keloSkinWaiting(performance.now()-F.t0)?1:0];
if(T.settled&&!q.some(Boolean))T.modelsIn=T.modelsIn||N();
const P=renderer.info.programs,L=P.filter(x=>shaderWarmLinked.has(x)).length;const k=q.join()+'|'+L+'/'+P.length;if(k!==last){last=k;W.push(N()+':'+k)}
if(T.modelsIn&&L===P.length)T.linked=T.linked||N();
if(!F.hold){T.first=N();T.pics=shaderWarmPictures.queue.length;return ok({T,W:W.filter((x,i)=>i%Math.ceil(W.length/28)===0||i===W.length-1)})}}}catch(e){T.err=String(e).slice(0,80)}setTimeout(look,10)};look()}));
console.log(JSON.stringify(r.T),r.W.join('  '));await b.close();srv.close()})();
