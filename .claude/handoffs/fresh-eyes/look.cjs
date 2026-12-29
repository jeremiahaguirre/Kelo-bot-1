// node look.cjs <site> <out.jpg> <setup.js|-> <views.js> [cols=4] [size=800x500] [hour] [day] [level]
// views.js: body of an async page function returning [{n, p:[x,y,z], t:[x,y,z], pre?:'js'}]
const fs=require('fs'),path=require('path'),R=require('path').join(__dirname,'../../../scripts/'),{execFileSync}=require('child_process'),{chromium}=require('playwright');
const {serve}=require(R+'perf-lib.cjs'),{CLOCK}=require(R+'solid-check.cjs');
const [,,site,out,setup,views,cols='4',size='800x500',hour='11',day='200',level='balanced']=process.argv,rd=f=>f==='-'?'':fs.readFileSync(f,'utf8');
(async()=>{const [W,H]=size.split('x').map(Number),srv=await serve(path.resolve(site)),base='http://127.0.0.1:'+srv.address().port;
const b=await chromium.launch(),page=await(await b.newContext({viewport:{width:W,height:H},serviceWorkers:'block'})).newPage();
page.on('pageerror',e=>console.log('PAGE ERROR',String(e.stack||e).slice(0,400)));
await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:404,body:''}));
await page.addInitScript(CLOCK,7);await page.addInitScript(l=>{localStorage.setItem('kelo-graphics',l);localStorage.setItem('kelo1_fps_cap','0');},level);
// SAVE=<all of localStorage as json>: that game (play-check --keep). Farm views want one: a farm put up by prepare('farm') stands on roads laid before it
if(process.env.SAVE)await page.addInitScript(s=>{for(const k in s)if(k!=='kelo-graphics')localStorage.setItem(k,s[k]);},JSON.parse(rd(process.env.SAVE)));
await page.goto(base+'/index.html',{timeout:120000,waitUntil:'load'});
await page.evaluate('window.__setup=async(wait,put)=>{'+rd(setup)+'\n};window.__views=async(wait,put)=>{'+rd(views)+'\n};0');
const r=await page.evaluate(async({hour,day})=>{const C=window.__clock;window.alert=()=>{};window.__pic=false;const RW=renderWorld;
 renderWorld=()=>{if(!window.__pic){renderer.info.render.frame++;return;}const v=window.__v;if(!v)return RW();const p=camera.position.clone(),q=camera.quaternion.clone();camera.position.set(...v.p);camera.lookAt(...v.t);camera.updateMatrixWorld(true);RW();camera.position.copy(p);camera.quaternion.copy(q);};
 shaderWarmFrame=()=>{};shaderWarmModel=async()=>null;if(typeof shaderWarmLink==='function')shaderWarmLink=()=>true;
 await C.idle();decideNextAction=async()=>{};runAutonomousLifeTick=()=>{};
 ensureCalendar().startDayOfYear=(ensureCalendar().startDayOfYear+ +day-worldNow().dayOfYear+DAYS_PER_YEAR)%DAYS_PER_YEAR;while(C.now<60000)await C.go(50);
 ensureCalendar().epoch-=((+hour-worldNow().hour+24)%24)/24*WORLD_DAY_MS;
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),put=(x,z)=>{state.botPos={x,z};state.targetPos={x,z};keloGroup.position.x=x;keloGroup.position.z=z;};
 let done=false,ret,err;(async()=>{try{await window.__setup(wait,put);ret=await window.__views(wait,put);}catch(e){err=String(e.stack);}done=true;})();
 while(!done&&C.now<2400000)await C.go(100);return err?{err}:ret;},{hour,day});
if(!r||r.err){console.log(r?r.err:r);process.exit(1);}
await page.addStyleTag({content:'body *{visibility:hidden!important} canvas.the-game{visibility:visible!important}'});await page.evaluate(()=>renderer.domElement.classList.add('the-game'));
const files=[];for(let i=0;i<r.length;i++){if(r[i].pre)await page.evaluate('(async()=>{'+r[i].pre+'})()');
const ok=await page.evaluate(async v=>{window.__v=v;await window.__clock.go(300);if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;window.__pic=true;await window.__clock.go(34);window.__pic=false;return 1;},r[i]);
 const f=out+'.'+i+'.jpg';await page.screenshot({path:f,type:'jpeg',quality:88});files.push([f,r[i].n]);}
const per=cols*5;for(let s=0;s*per<files.length;s++){const a=[];for(const[f,n]of files.slice(s*per,(s+1)*per))a.push('-label',String(n).replace(/[%\\@]/g,' '),f);execFileSync('montage',[...a,'-tile',cols+'x','-geometry',Math.floor(1600/cols)-4+'x+2+2','-pointsize','13',out.replace('.jpg','-'+(s+1)+'.jpg')]);}
files.forEach(f=>fs.unlinkSync(f[0]));console.log(files.length+' views');await b.close();srv.close();})().catch(e=>{console.log(String(e.stack).slice(0,5000));process.exit(1);});
