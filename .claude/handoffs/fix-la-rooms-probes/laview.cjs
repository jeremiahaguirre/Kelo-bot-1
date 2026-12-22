// Pictures and brightness in LA (or at home) from fixed spots. SITE=_site HOUR=19 LEVEL=high OUT=dir VIEWS=views.json node laview.cjs
// VIEWS: [{ n: name, js: 'run first', p: [x, y, z], t: [x, y, z] }], places in LA's own units (x, z from LA_ORIGIN; HOME=1: the world's)
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const {serve}=require('../../../scripts/perf-lib.cjs');
(async()=>{
 const srv=await serve(path.resolve(process.env.SITE||'_site')),base='http://127.0.0.1:'+srv.address().port,HOME=!!process.env.HOME_WORLD;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await(await b.newContext({viewport:{width:+(process.env.W||640),height:+(process.env.H||360)}})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:404,body:''}));
 await p.addInitScript(l=>{try{localStorage.setItem('kelo-graphics',l)}catch(e){}},process.env.LEVEL||'high');
 await p.goto(base+'/',{waitUntil:'load',timeout:120000});
 await p.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&renderer.info.render.frame>5&&keloGroup,null,{timeout:120000});
 await p.evaluate(async([home,hour,pre])=>{decideNextAction=async()=>{};state.isBusy=true;
  window.__r=renderWorld;renderWorld=()=>{};window.__setHour=h=>{const c=ensureCalendar();c.epoch-=((h-worldNow().hour+24)%24)/24*WORLD_DAY_MS};__setHour(hour);
  if(!home){await ensureLaLoaded();laSetUnlocked(true,'test');laSceneEnter()}
  window.exploreCameraUpdate=()=>{const v=window.__v;if(!v)return;camera.position.set(...v.p);camera.fov=v.fov||50;camera.updateProjectionMatrix();camera.lookAt(...v.t);camera.updateMatrixWorld()};
  if(pre)await eval(pre)},[HOME,+(process.env.HOUR||19),process.env.PRE||'']);
 if(!HOME)await p.waitForFunction(()=>typeof laWorld!=='undefined'&&laWorld&&laWorld.shops&&laWorld.station&&laWorld.interiors,null,{timeout:120000});
 await p.waitForTimeout(+(process.env.SETTLE||12000));
 const views=JSON.parse(fs.readFileSync(process.env.VIEWS));const out=process.env.OUT;if(out)fs.mkdirSync(out,{recursive:true});
 for(const v of views){
  await p.evaluate(async([v,home])=>{const o=home?[0,0,0]:[LA_ORIGIN.x,0,LA_ORIGIN.z],add=a=>a.map((q,i)=>q+o[i]);if(v.js)await eval(v.js);const w=window.__at?window.__at:null;__v={p:add(v.p||w.p),t:add(v.t||w.t),fov:v.fov};window.__at=null},[v,HOME]);
  await p.waitForTimeout(v.wait||2500);
  const r=await p.evaluate(()=>{exploreCameraUpdate();__r();__r();const c=renderer.domElement,k=document.createElement('canvas');k.width=64;k.height=36;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,64,36);const d=x.getImageData(0,0,64,36).data,L=(a,b)=>{let s=0,n=0;for(let j=a;j<b;j++)for(let i=0;i<64;i++){const q=(j*64+i)*4;s+=.2126*d[q]+.7152*d[q+1]+.0722*d[q+2];n++}return +(s/n).toFixed(1)};return{u:c.toDataURL('image/jpeg',.85),all:L(0,36),floor:L(24,36),calls:renderer.info.render.calls,lamp:laWorldLamp()};function laWorldLamp(){return typeof laWorld!=='undefined'&&laWorld&&laWorld.roomLight?+laWorld.roomLight.intensity.toFixed(1):null}});
  if(out)fs.writeFileSync(path.join(out,v.n+'.jpg'),Buffer.from(r.u.split(',')[1],'base64'));console.log(v.n,'mean',r.all,'lower third',r.floor,'lamp',r.lamp);}
 console.log('errors',errors.length,errors.slice(0,3));await b.close();srv.close();
})().catch(e=>{console.log('FATAL',e.stack);process.exit(1)});
