// Every LA place by day and by night, outside and (rooms) inside: one picture each. OUT=dir HOURS=12.5,21 LEVEL=high SITE=_site node walkla.cjs
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const {serve}=require('../../../scripts/perf-lib.cjs');
(async()=>{
 const srv=await serve(path.resolve(process.env.SITE||'_site')),base='http://127.0.0.1:'+srv.address().port,out=process.env.OUT;fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await(await b.newContext({viewport:{width:480,height:270}})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:404,body:''}));
 await p.addInitScript(l=>{try{localStorage.setItem('kelo-graphics',l)}catch(e){}},process.env.LEVEL||'high');
 await p.goto(base+'/',{waitUntil:'load',timeout:120000});
 await p.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&renderer.info.render.frame>5&&keloGroup,null,{timeout:120000});
 await p.evaluate(async()=>{decideNextAction=async()=>{};state.isBusy=true;window.__r=renderWorld;renderWorld=()=>{};window.__setHour=h=>{const c=ensureCalendar();c.epoch-=((h-worldNow().hour+24)%24)/24*WORLD_DAY_MS};
  await ensureLaLoaded();laSetUnlocked(true,'test');laSceneEnter();window.exploreCameraUpdate=()=>{const v=window.__v;if(!v)return;camera.position.set(...v.p);camera.fov=56;camera.updateProjectionMatrix();camera.lookAt(...v.t);camera.updateMatrixWorld()}});
 await p.waitForFunction(()=>typeof laWorld!=='undefined'&&laWorld&&laWorld.shops&&laWorld.interiors,null,{timeout:120000});
 const views=await p.evaluate(only=>{const W=laWorld,O=LA_ORIGIN,V=[],R=new THREE.Raycaster();R.camera=camera;const solid=scene.children;
  for(const [id,q] of Object.entries(W.places)){const d=q.door,wx=d.x>5000,x=wx?d.x:d.x+O.x,z=wx?d.z:d.z+O.z,y=(d.y||0)+2.4;let best=[0,-1];
   const sh=W.shops[id],g=sh&&(sh.g||sh.frame);
   for(let i=0;i<16;i++){const a=i*Math.PI/8,o=new THREE.Vector3(x,y,z),v=new THREE.Vector3(Math.sin(a),.22,Math.cos(a)).normalize();R.set(o,v);R.far=15;const h=R.intersectObjects(solid,true).find(h=>h.object.isMesh&&h.object.visible&&![].concat(h.object.material)[0].transparent);let c=h?h.distance:15;if(g)c+=2*Math.cos(a-g.rotation.y);if(c>best[1])best=[a,c]}
   const L=Math.max(3,Math.min(13,best[1]-.8)),a=best[0];V.push({n:id,p:[x+Math.sin(a)*L,y+L*.22,z+Math.cos(a)*L],t:[x-Math.sin(a)*4,y+.4,z-Math.cos(a)*4]});
   if(g&&(sh.D||(W.roofs||[]).some(r=>r.group===g&&r.shellH))){const D=((W.roofs.find(r=>r.group===g)||{}).D)||sh.D,i=laShopToLocal(sh,0,-1.2),j=laShopToLocal(sh,0,-D);V.push({n:id+'-in',shop:id,p:[i.x+O.x,3.4,i.z+O.z],t:[j.x+O.x,1.6,j.z+O.z]})}}
  return V.filter(v=>new RegExp(only).test(v.n))},process.env.ONLY||'.');
 console.log(views.length,views.map(v=>v.n).join(' '));
 for(const h of (process.env.HOURS||'12.5,21').split(',').map(Number)){await p.evaluate(h=>{__setHour(h)},h);await p.waitForTimeout(6000);
  for(const v of views){await p.evaluate(v=>{__v=v;laTrip.inLA=true;indoorTrip.pos=indoorTrip.pos||{x:0,y:0,z:0};{const k=v.shop?[(v.p[0]+v.t[0])/2,(v.p[2]+v.t[2])/2]:[v.t[0],v.t[2]];indoorTrip.pos.x=k[0];indoorTrip.pos.z=k[1];indoorTrip.pos.y=.24;keloGroup.position.set(k[0]+40,-30,k[1])}[skyMesh,starField].forEach(o=>o&&o.position.set(v.p[0],0,v.p[2]));try{laInteriorLight(v.shop?laWorld.shops[v.shop]:null)}catch(e){}},v);await p.waitForTimeout(1300);
   const u=await p.evaluate(()=>{exploreCameraUpdate();[skyMesh,starField].forEach(o=>o&&o.position.copy(camera.position));chunkFrame(performance.now());__r();__r();return renderer.domElement.toDataURL('image/jpeg',.85)});fs.writeFileSync(path.join(out,(h<18?'day-':'night-')+v.n+'.jpg'),Buffer.from(u.split(',')[1],'base64'))}console.log('done',h)}
 console.log('errors',errors.length,errors.slice(0,3));await b.close();srv.close();
})().catch(e=>{console.log('FATAL',e.stack);process.exit(1)});
