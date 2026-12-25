// node live.cjs site label [level] : waits for /tmp/claude-0/s/618176735498/scratchpad/q/label.N.js, runs it as an async body with C, writes .txt; __pic(name) makes a picture
const R='/home/user/Kelo-bot-1/',path=require('path'),fs=require('fs'),{chromium}=require('playwright'),{serve}=require(R+'scripts/perf-lib.cjs'),{CLOCK}=require(R+'scripts/solid-check.cjs');
const [,,site,L,level='high']=process.argv,HOUR=+process.env.HOUR||9,DAY=+process.env.DAY||200,LA=!!process.env.LA;
(async()=>{const srv=await serve(path.resolve(site)),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch(),page=await(await b.newContext({viewport:{width:+process.env.W||960,height:+process.env.H||540},serviceWorkers:'block'})).newPage(),errs=[];
page.on('console',m=>{const t=m.text();if(t.startsWith('@'))console.log(t.slice(0,400));});page.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,200)));
await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:404,body:''}));
await page.addInitScript(CLOCK,+process.env.SEED||7);await page.addInitScript(l=>{localStorage.setItem('kelo-graphics',l);localStorage.setItem('kelo1_perf_level','high');},level);
await page.exposeFunction('__save',(n,d)=>fs.writeFileSync('/tmp/claude-0/s/618176735498/scratchpad/q/'+n+'.jpg',Buffer.from(d.split(',')[1],'base64')));
await page.goto(base+'/index.html',{timeout:180000,waitUntil:'load'});
await page.evaluate(async({HOUR,DAY,LA})=>{const C=window.__clock;window.alert=()=>{};window.__rw=renderWorld;renderWorld=()=>{renderer.info.render.frame++;scene.updateMatrixWorld();};window.renderWorld=renderWorld;
shaderWarmFrame=()=>{};shaderWarmModel=async()=>null;if(typeof shaderWarmLink==='function')shaderWarmLink=()=>true;
await C.idle();decideNextAction=async()=>{};runAutonomousLifeTick=()=>{};getStuckInSnow=()=>{};if(LA)state.unlockedFeatures={...(state.unlockedFeatures||{}),laExpansion:{at:Date.now(),via:'test'}};
ensureCalendar().startDayOfYear=(ensureCalendar().startDayOfYear+DAY-worldNow().dayOfYear+DAYS_PER_YEAR)%DAYS_PER_YEAR;ensureCalendar().epoch-=((HOUR-worldNow().hour+24)%24)/24*WORLD_DAY_MS;
state.placesNoticed=Object.assign(state.placesNoticed||{},{workshop:Date.now(),plant:Date.now()});
while(C.now<15000)await C.go(50);for(let i=0;i<3000&&!keloIsFree();i++)await C.go(1000/30);
// a picture: eye, look-at (or null: the game's own camera)
window.__pic=async(n,e,t)=>{const p=camera.position.clone(),q=camera.quaternion.clone();if(e){camera.position.set(...e);camera.lookAt(...t);}camera.updateMatrixWorld();scene.updateMatrixWorld();window.__rw();const d=renderer.domElement.toDataURL('image/jpeg',0.85);await window.__save(n,d);camera.position.copy(p);camera.quaternion.copy(q);};
window.__run=async(f,cap,each)=>{let r,d=false,n=0;const t=C.now;f().then(q=>{r=q;d=true},e=>{r='ERR '+e.stack;d=true});while(!d&&C.now-t<cap*1000){await C.go(1000/30);if(each)await each((C.now-t)/1000,n++);}return[d?r:'STILL',+((C.now-t)/1000).toFixed(1)];};
},{HOUR,DAY,LA});fs.writeFileSync(`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.ready`,'');const cdp=await page.context().newCDPSession(page);setInterval(async()=>{const f=`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.pause`;if(!fs.existsSync(f))return;fs.unlinkSync(f);await cdp.send('Debugger.enable');cdp.once('Debugger.paused',e=>{console.log('STACK '+e.callFrames.slice(0,14).map(c=>c.functionName+':'+c.location.lineNumber+':'+c.location.columnNumber).join(' < '));cdp.send('Debugger.resume');});cdp.send('Debugger.pause');},500);console.log('ready',errs.length,errs[0]||'');
for(let n=1;;){if(fs.existsSync(`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.stop`))break;const f=`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.${n}.js`;if(!fs.existsSync(f)){await new Promise(r=>setTimeout(r,150));continue;}
let r;try{r=await page.evaluate('(async()=>{const C=window.__clock;'+fs.readFileSync(f,'utf8')+'\n})()');}catch(e){r='FAIL '+String(e.message).slice(0,600);}
fs.writeFileSync(`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.${n}.tmp`,(typeof r==='string'?r:JSON.stringify(r))+(errs.length?'\nPAGE ERRORS '+errs.length+' '+errs[0]:''));fs.renameSync(`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.${n}.tmp`,`/tmp/claude-0/s/618176735498/scratchpad/q/${L}.${n}.txt`);n++;}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
