const path=require('path');const {serve}=require('../../../scripts/perf-lib.cjs');const {chromium}=require('playwright');
(async()=>{const srv=await serve(path.resolve(process.argv[2])),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),p=await(await b.newContext({viewport:{width:320,height:240}})).newPage();
await p.route('**/*',q=>(!q.request().url().startsWith(base)?q.fulfill({status:404,body:''}):q.continue()));
await p.addInitScript(()=>{try{localStorage.setItem('kelo-graphics','high')}catch(e){}
const G=WebGL2RenderingContext.prototype,L=window.__L=[];const lk=G.linkProgram,gp=G.getProgramParameter,ss=G.shaderSource;G.shaderSource=function(s,t){s.__t=t;return ss.call(this,s,t)};
G.linkProgram=function(x){gp.call(this,x,35714);const a=performance.now();lk.call(this,x);gp.call(this,x,35714);const S=this.getAttachedShaders(x);const f=S.map(s=>s.__t).join('');L.push({ms:performance.now()-a,at:a,len:f.length,h:f})}});
await p.goto(base+'/index.html',{waitUntil:'commit'});
const r=await p.evaluate(()=>new Promise(ok=>{const look=()=>{try{if(shaderWarmFirst.t0&&!shaderWarmFirst.hold){const P=renderer.info.programs;return ok({t:performance.now(),n:__L.length,L:__L.map((e,i)=>({ms:e.ms,at:e.at,name:(e.h.match(/#define SHADER_NAME (.*)/)||[])[1],type:(e.h.match(/#define SHADER_TYPE (.*)/)||[])[1],phys:/PHYSICAL/.test(e.h),defs:(e.h.match(/#define USE_\w+/g)||[]).map(q=>q.slice(12)).filter((x,i,a)=>a.indexOf(x)===i).join(' '),len:e.len,src:e.h}))})}}catch(e){}setTimeout(look,10)};look()}));
require('fs').writeFileSync(process.argv[3],JSON.stringify(r));console.log(r.t|0,r.n,'sum',Math.round(r.L.reduce((a,e)=>a+e.ms,0)));await b.close();srv.close()})();
