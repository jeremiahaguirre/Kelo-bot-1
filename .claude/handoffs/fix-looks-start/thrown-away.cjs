const path=require('path');const {serve}=require('../../../scripts/perf-lib.cjs');const {chromium}=require('playwright');
(async()=>{for(const d of process.argv.slice(2)){const srv=await serve(path.resolve(d)),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),p=await(await b.newContext({viewport:{width:320,height:240}})).newPage();
await p.route('**/*',q=>(!q.request().url().startsWith(base)?q.fulfill({status:404,body:''}):q.continue()));
await p.addInitScript(()=>{Error.stackTraceLimit=25;try{localStorage.setItem('kelo-graphics','high')}catch(e){}const G=WebGL2RenderingContext.prototype,D=window.__D=[],o=G.deleteProgram;G.deleteProgram=function(x){D.push([Math.round(performance.now()),new Error().stack.split('\n').slice(2).map(q=>q.trim().split(' ')[1]).filter(q=>q&&!/^https?:/.test(q)).slice(0,9).join('<')]);return o.call(this,x)}});
await p.goto(base+'/index.html',{waitUntil:'commit'});
const r=await p.evaluate(()=>new Promise(ok=>{const look=()=>{try{if(shaderWarmFirst.t0&&!shaderWarmFirst.hold)return ok({D:__D,ms:keloShaderWarmup.ms+keloShaderWarmup.t0})}catch(e){}setTimeout(look,10)};look()}));
console.log('=='+d,'released',r.ms|0,'programs thrown away before it:',r.D.filter(x=>x[0]<r.ms).length);r.D.forEach(x=>console.log(' ',x.join(' ')));await b.close();srv.close()}})();
