// node pier.cjs <site> <out prefix> <hour> "<cam rel to carousel dx,dy,dz,lookdx,ly,lz>;..." [level] [w h] [scale]
const R=require('path').join(__dirname,'../../../scripts/'),{chromium}=require('playwright'),fs=require('fs'),{serve}=require(R+'perf-lib.cjs');
(async()=>{const [,,site,out,hour,cams,level='high',w='1280',h='720',scale='1']=process.argv,s=await serve(site),b=await chromium.launch(),p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+scale}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(g=>{localStorage.setItem('kelo-graphics',g);const iv=()=>{try{state.isBusy=true}catch(e){}requestAnimationFrame(iv)};requestAnimationFrame(iv)},level);
if(process.env.HK)await p.addInitScript(k=>{window.__hk=+k},process.env.HK);await p.goto('http://127.0.0.1:'+s.address().port+'/index.html');await p.waitForFunction(()=>typeof ensureLaLoaded==='function'&&typeof renderer!=='undefined'&&renderer&&typeof renderWorld==='function',null,{timeout:60000});await p.waitForTimeout(6000);
await p.evaluate(async h=>{await ensureLaLoaded();await new Promise(r=>setTimeout(r,1200));laSetUnlocked(true,'test');laLife=()=>{};const wn=worldNow;worldNow=function(){const r=wn.apply(this,arguments);return{...r,hour:h,isNight:h<6||h>20}};window.__rw=renderWorld;renderWorld=()=>{};laSceneEnter();laShowLayers(true);renderWorld=()=>{}},+hour);
for(let i=0;i<60;i++){const ok=await p.evaluate(()=>typeof laWorld!=='undefined'&&laWorld&&laWorld.carousel&&(!('LA_HORSE_COLOURS' in window||typeof LA_HORSE_COLOURS!=='undefined')||!!laWorld.carousel.carved));if(ok)break;await p.waitForTimeout(500)}
await p.waitForTimeout(4000);
const C=cams.split(';').map(c=>c.split(',').map(Number));
for(let i=0;i<C.length;i++){const r=await p.evaluate(async c=>{const W=laWorld,o=new THREE.Vector3();W.carousel.spin.getWorldPosition(o);W.carousel.hold=true;W.carousel.spin.rotation.y=Math.PI*1.5;
exploreCameraUpdate=()=>{camera.position.set(o.x+c[0],o.y+c[1],o.z+c[2]);controls.target.set(o.x+c[3],o.y+c[4],o.z+c[5]);camera.lookAt(controls.target);return true};await new Promise(r=>setTimeout(r,1200));
const I=renderer.info,had=I.autoReset;const n=()=>{I.autoReset=false;window.__rw();I.reset();window.__rw();const q=[I.render.calls,I.render.triangles];I.autoReset=had;return q};const all=n();W.carousel.spin.visible=false;const less=n();W.carousel.spin.visible=true;for(let k=0;k<2;k++)window.__rw();
return{all,carousel:[all[0]-less[0],all[1]-less[1]],lists:W.carousel.spin.children.filter(m=>m.isInstancedMesh).map(m=>m.name+':'+m.keloList).join(),pic:renderer.domElement.toDataURL('image/jpeg',.93)}},C[i]);
fs.writeFileSync(out+'-'+i+'.jpg',Buffer.from(r.pic.split(',')[1],'base64'));console.log(i,'frame',r.all.join('/'),'carousel',r.carousel.join('/'),r.lists)}
console.log('errors',errs.length,errs.slice(0,3).join('|'));await b.close();s.close();process.exit(0)})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
