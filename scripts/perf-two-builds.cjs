// Two builds in ONE page (two frames of one process) taking turns every few frames on Workshop floor 2, the other standing still. The first
// frame of the two comes out a few % slower whatever it holds: run it both ways round.
//   node scripts/perf-two-builds.cjs <siteA> <siteB> [high|fast]   env: ROUNDS, BLOCK, SETTLE, SEAT=1-4
const path=require('path'),http=require('http');const R=require('path').resolve(__dirname,'..');const{chromium}=require('playwright'),{serve}=require(R+'/scripts/perf-lib.cjs');
const LEVEL=process.argv[4]||'high',ROUNDS=+(process.env.ROUNDS||50),BLOCK=+(process.env.BLOCK||6);
const T0=Date.now();(async()=>{const A=await serve(process.argv[2]),B=await serve(process.argv[3]);
const br=await chromium.launch(),ctx=await br.newContext({viewport:{width:1280,height:1460}}),page=await ctx.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.addInitScript(l=>{if(window.top===window)return;try{localStorage.setItem('kelo-graphics',l);localStorage.setItem('kelo1_perf_level','high');localStorage.setItem('kelo1_fps_cap','0');}catch(e){}
let s=7;Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
window.__hold=false;const raf=window.requestAnimationFrame.bind(window);let q=[];window.requestAnimationFrame=f=>window.__hold?(q.push(f),0):raf(f);window.__go=()=>{window.__hold=false;const w=q;q=[];w.forEach(f=>raf(f));};
const si=window.setInterval.bind(window);window.setInterval=(f,ms,...a)=>si(()=>{if(!window.__hold)f(...a);},ms);
window.__n=0;const pr=WebGL2RenderingContext.prototype;for(const m of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])pr[m]=()=>{window.__n++;};},LEVEL);
await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.fulfill({status:404,body:''}));const h=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(`<body style="margin:0"><iframe name=a width=1280 height=720 src="http://127.0.0.1:${A.address().port}/"></iframe><iframe name=b width=1280 height=720 src="http://127.0.0.1:${B.address().port}/"></iframe>`);}).listen(0,'127.0.0.1');await new Promise(r=>h.on('listening',r));
await page.goto(`http://127.0.0.1:${h.address().port}/`);const f=[page.frame('a'),page.frame('b')];
for(const x of f){await x.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&renderer.info.render.frame>5&&typeof realModelQueue!=='undefined'&&realModelQueue.length===0&&realModelLoading===0,null,{timeout:120000,polling:250});}
const S=[[0,8,Math.PI],[0,-8,0],[0,0,-Math.PI/2],[0,0,Math.PI/2]];
for(const x of f)await x.evaluate(()=>{decideNextAction=async()=>{};agendaTick=goalsTick=runAutonomousLifeTick=runFamiliarRoutineTick=agendaLifeTick=()=>false;noticeNewPlaces=async()=>false;tryActivity=async()=>false;
const cal=ensureCalendar();cal.epoch-=((12-worldNow().hour+24)%24)/24*WORLD_DAY_MS;cal.epoch-=((190-worldNow().dayOfYear+365)%365)*WORLD_DAY_MS;applyTimeOfDay();window.__rows=null;const an=animateDiorama;animateDiorama=function(...a){const n=__n,s=performance.now();try{return an.apply(this,a);}finally{if(__rows)__rows.push([performance.now()-s,__n-n]);}};
shopVisitStart('f1');setTimeout(()=>svTravel({floor:2,x:WORKSHOP_SITE.x,z:WORKSHOP_SITE.z+8,yaw:Math.PI},1500),1500);});
await page.waitForTimeout(12000);const med=v=>{v=[...v].sort((a,b)=>a-b);return v[v.length>>1];};
const T=S.map(()=>[[],[]]),D=S.map(()=>[[],[]]);
console.log('boot',((Date.now()-T0)/1000)|0);for(let s=0;s<4;s++){if(process.env.SEAT&&+process.env.SEAT!==s+1)continue;for(const x of f)await x.evaluate(([X,Z,y])=>{__go();Object.assign(shopVisit,{x:WORKSHOP_SITE.x+X,z:WORKSHOP_SITE.z+Z,yaw:y,pitch:0.12,trans:null});},S[s]);await page.waitForTimeout(+(process.env.SETTLE||12000));
for(let r=0;r<ROUNDS;r++)for(const k of r%2?[1,0]:[0,1]){await f[1-k].evaluate(()=>{__hold=true;});const v=await f[k].evaluate(async n=>{__go();await new Promise(r=>setTimeout(r,40));__rows=[];while(__rows.length<n)await new Promise(r=>setTimeout(r,8));const v=__rows;__rows=null;return v;},BLOCK);T[s][k].push(...v.slice(1).map(q=>q[0]));D[s][k].push(med(v.map(q=>q[1])));}console.log('seat done',((Date.now()-T0)/1000)|0);}
const tm=v=>{v=[...v].sort((a,b)=>a-b);const n=v.length;v=v.slice(n*0.1|0,n*0.75|0);return v.reduce((a,b)=>a+b,0)/v.length;};let q=[0,0,0,0];T.forEach((t,s)=>{if(!t[0].length)return;const a=tm(t[0]),b=tm(t[1]),h=t[0].length>>1,h1=tm(t[0].slice(0,h)),h2=tm(t[0].slice(h));q=[q[0]+a,q[1]+b,q[2]+h1,q[3]+h2];console.log(LEVEL,'seat',s+1,'A',a.toFixed(2),'B',b.toFixed(2),((b/a-1)*100).toFixed(1)+'%','draws',med(D[s][0]),med(D[s][1]));});
console.log(LEVEL,'sum A',q[0].toFixed(2),'B',q[1].toFixed(2),((q[1]/q[0]-1)*100).toFixed(1)+'%','A first/second half',q[2].toFixed(2),q[3].toFixed(2));console.log('errors',errs.length,errs[0]||'');await br.close();process.exit();})().catch(e=>{console.log('FATAL',e.message);process.exit(1);});
