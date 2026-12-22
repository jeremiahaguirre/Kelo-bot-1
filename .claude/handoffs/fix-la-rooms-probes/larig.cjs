// The game held open in LA, driven over HTTP, so looks can be tried without a reload. SITE=_site PORT=9101 LEVEL=high node larig.cjs
//  curl -d 'js' :9101/eval            runs it (async body), prints what it returns as JSON
//  curl -d '{"v":"arcade,wheel","h":21,"js":"","out":"dir","tag":"a-"}' :9101/shot   pictures of the places in views (window.__views)
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),http=require('http');const {serve}=require('../../../scripts/perf-lib.cjs');
(async()=>{
 const srv=await serve(path.resolve(process.env.SITE||'_site')),base='http://127.0.0.1:'+srv.address().port;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await(await b.newContext({viewport:{width:+(process.env.W||480),height:+(process.env.H||270)}})).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:404,body:''}));
 await p.addInitScript(l=>{try{localStorage.setItem('kelo-graphics',l)}catch(e){}},process.env.LEVEL||'high');
 await p.goto(base+'/',{waitUntil:'load',timeout:120000});
 await p.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&renderer.info.render.frame>5&&keloGroup,null,{timeout:120000});
 await p.evaluate(async()=>{decideNextAction=async()=>{};state.isBusy=true;window.__r=renderWorld;renderWorld=()=>{};window.__setHour=h=>{const c=ensureCalendar();c.epoch-=((h-worldNow().hour+24)%24)/24*WORLD_DAY_MS};
  await ensureLaLoaded();laSetUnlocked(true,'test');laSceneEnter();window.exploreCameraUpdate=()=>{const v=window.__v;if(!v)return;camera.position.set(...v.p);camera.fov=v.fov||56;camera.updateProjectionMatrix();camera.lookAt(...v.t);camera.updateMatrixWorld()}});
 await p.waitForFunction(()=>typeof laWorld!=='undefined'&&laWorld&&laWorld.shops&&laWorld.interiors,null,{timeout:180000});
 const make=()=>p.evaluate(()=>{const W=laWorld,O=LA_ORIGIN,V=[],R=new THREE.Raycaster();R.camera=camera;const solid=scene.children;
  for(const [id,q] of Object.entries(W.places)){const d=q.door,wx=d.x>5000,x=wx?d.x:d.x+O.x,z=wx?d.z:d.z+O.z,y=(d.y||0)+2.4;let best=[0,-1];
   const sh=W.shops[id],g=sh&&(sh.g||sh.frame);
   for(let i=0;i<16;i++){const a=i*Math.PI/8,o=new THREE.Vector3(x,y,z),v=new THREE.Vector3(Math.sin(a),.22,Math.cos(a)).normalize();R.set(o,v);R.far=15;const h=R.intersectObjects(solid,true).find(h=>h.object.isMesh&&h.object.visible&&![].concat(h.object.material)[0].transparent);let c=h?h.distance:15;if(g)c+=2*Math.cos(a-g.rotation.y);if(c>best[1])best=[a,c]}
   const L=Math.max(3,Math.min(13,best[1]-.8)),a=best[0];V.push({n:id,p:[x+Math.sin(a)*L,y+L*.22,z+Math.cos(a)*L],t:[x-Math.sin(a)*4,y+.4,z-Math.cos(a)*4]});
   if(g&&(sh.D||(W.roofs||[]).some(r=>r.group===g&&r.shellH))){const D=((W.roofs.find(r=>r.group===g)||{}).D)||sh.D,i=laShopToLocal(sh,0,-1.2),j=laShopToLocal(sh,0,-D);V.push({n:id+'-in',shop:id,p:[i.x+O.x,3.4,i.z+O.z],t:[j.x+O.x,1.6,j.z+O.z]})}}
  window.__views=V;return V.map(v=>v.n).join(' ')});
 if(process.env.VIEWS){const V=JSON.parse(fs.readFileSync(process.env.VIEWS));await p.evaluate(V=>{window.__views=V},V);console.log('views',V.length)}else{console.log('views',await make());fs.writeFileSync(process.env.SAVEVIEWS||'/dev/null',await p.evaluate(()=>JSON.stringify(__views)))}
 const shot=async o=>{const out=o.out||'.';fs.mkdirSync(out,{recursive:true});if(o.h!==undefined){await p.evaluate(h=>__setHour(h),o.h);await p.waitForTimeout(o.settle===undefined?4500:o.settle)}if(o.js)await p.evaluate(o.js);
  const names=await p.evaluate(q=>__views.filter(v=>new RegExp('^('+q.split(',').join('|')+')$').test(v.n)).map(v=>v.n),o.v),R=[];
  for(const n of names){await p.evaluate(n=>{const v=__views.find(v=>v.n===n);__v=v;laTrip.inLA=true;indoorTrip.active=true;indoorTrip.pos=indoorTrip.pos||{x:0,y:0,z:0};const k=v.shop?[(v.p[0]+v.t[0])/2,(v.p[2]+v.t[2])/2]:[v.t[0],v.t[2]];indoorTrip.pos.x=k[0];indoorTrip.pos.z=k[1];indoorTrip.pos.y=.24;keloGroup.position.set(k[0]+40,-30,k[1]);[skyMesh,starField].forEach(o=>o&&o.position.set(v.p[0],0,v.p[2]));laTrip.room=v.shop?laWorld.shops[v.shop]:null;try{if(v.shop||window.__in)laInteriorLight(v.shop?laWorld.shops[v.shop]:null);window.__in=v.shop}catch(e){}},n);
   await p.waitForTimeout(o.wait||900);
   const r=await p.evaluate(()=>{exploreCameraUpdate();[skyMesh,starField].forEach(o=>o&&o.position.copy(camera.position));chunkFrame(performance.now());const a=performance.now();__r();__r();const c=renderer.domElement,k=document.createElement('canvas');k.width=64;k.height=36;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,64,36);const d=x.getImageData(0,0,64,36).data,L=(a,b)=>{let s=0,n=0;for(let j=a;j<b;j++)for(let i=0;i<64;i++){const q=(j*64+i)*4;s+=.2126*d[q]+.7152*d[q+1]+.0722*d[q+2];n++}return Math.round(s/n)};return{u:c.toDataURL('image/jpeg',.88),all:L(0,36),low:L(24,36),calls:renderer.info.render.calls}});
   fs.writeFileSync(path.join(out,(o.tag||'')+n+'.jpg'),Buffer.from(r.u.split(',')[1],'base64'));R.push(n+' '+r.all+'/'+r.low)}
  return R.join('  ')};
 http.createServer((q,s)=>{let d='';q.on('data',c=>d+=c).on('end',async()=>{try{const r=q.url==='/eval'?await p.evaluate('(async()=>{'+d+'})()'):q.url==='/shot'?await shot(JSON.parse(d)):q.url==='/errors'?errors:(setTimeout(()=>b.close().then(()=>process.exit(0)),50),'bye');s.end((typeof r==='string'?r:JSON.stringify(r))+'\n')}catch(e){s.end('ERR '+e.message.slice(0,600)+'\n')}})}).listen(+(process.env.PORT||9101),'127.0.0.1',()=>console.log('ready'));
})().catch(e=>{console.log('FATAL',e.stack);process.exit(1)});
