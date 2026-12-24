// node trace.cjs <dir>: what the graphics process does from 1.5 s to the hold's end (no limit)
const path=require('path'),fs=require('fs');const {serve}=require('../../../scripts/perf-lib.cjs');const {chromium}=require('playwright');
(async()=>{const d=process.argv[2],srv=await serve(path.resolve(d)),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),p=await(await b.newContext({viewport:{width:320,height:240}})).newPage();
await p.route('**/*',q=>(!q.request().url().startsWith(base)?q.fulfill({status:404,body:''}):q.continue()));
await p.addInitScript(()=>{const ST=window.setTimeout;window.setTimeout=(f,ms,...a)=>ST(f,ms,...a);try{localStorage.setItem('kelo-graphics','high')}catch(e){}performance.mark('KELO0')});
const f='trace-'+path.basename(d)+'.json';await b.startTracing(p,{path:f,categories:['gpu','viz','toplevel','cc','blink.user_timing','disabled-by-default-gpu.service','gpu.angle','disabled-by-default-gpu.device','v8','devtools.timeline']});
await p.goto(base+'/index.html',{waitUntil:'commit'});
await p.waitForFunction(()=>{try{return shaderWarmFirst.t0&&!shaderWarmFirst.hold}catch(e){return false}},null,{polling:50,timeout:60000});
const rel=await p.evaluate(()=>keloShaderWarmup.ms+keloShaderWarmup.t0);await b.stopTracing();await b.close();srv.close();
const E=JSON.parse(fs.readFileSync(f)).traceEvents,pn={},tn={};E.forEach(e=>{if(e.ph==='M'&&e.name==='process_name')pn[e.pid]=e.args.name;if(e.ph==='M'&&e.name==='thread_name')tn[e.pid+':'+e.tid]=e.args.name});
const z=E.filter(e=>e.name==='KELO0').map(e=>e.ts).pop();console.log('=='+d,'released',rel|0,'events',E.length);
const G=E.filter(e=>e.ph==='X'&&/GPU/i.test(pn[e.pid]||'')&&e.ts>z+1.5e6&&e.ts<z+rel*1000);const th={};G.forEach(e=>{const k=tn[e.pid+':'+e.tid]||e.tid;(th[k]=th[k]||{});const t=th[k][e.name]=th[k][e.name]||[0,0,0];t[0]++;t[1]+=e.dur;t[2]=Math.max(t[2],e.dur)});
for(const k in th)console.log(' ['+k+']',Object.entries(th[k]).sort((a,b)=>b[1][1]-a[1][1]).slice(0,9).map(([n,v])=>`${n} ${v[0]}x ${v[1]/1000|0}ms max ${v[2]/1000|0}`).join('; '));
const big=G.filter(e=>e.dur>300e3).sort((a,b)=>a.ts-b.ts).slice(0,45);console.log(big.map(e=>`${((e.ts-z)/1000)|0}+${(e.dur/1000)|0} ${e.name} ${JSON.stringify(e.args||{}).slice(0,90)} [${tn[e.pid+':'+e.tid]||e.tid}]`).join('\n'));
})().catch(e=>{console.error(e);process.exit(1)});
