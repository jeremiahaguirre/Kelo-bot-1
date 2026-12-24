const path=require('path'),fs=require('fs'),{serve,boot}=require('../../../scripts/perf-lib.cjs');
(async()=>{const srv=await serve(path.resolve(process.argv[2])),s=await boot(srv,{level:'high',nodraw:true,seed:7,settle:1000,width:960,height:600}),p=s.page;
const r=await p.evaluate(async()=>{decideNextAction=async()=>{};state.isBusy=true;const cal=ensureCalendar();cal.epoch-=((12-worldNow().hour+24)%24)/24*WORLD_DAY_MS;applyTimeOfDay();
 buildWorkshop3D();await new Promise(r=>setTimeout(r,2500));wsBuildQueued(Infinity);await Promise.all(Object.values(ML_FILES).map(q=>q.promise));await new Promise(r=>setTimeout(r,8000));
 const c=document.createElement('canvas');c.width=960;c.height=600;const out={},x=c.getContext('2d');window.__still=true;
 const sc=new THREE.Scene();sc.environment=scene.environment;sc.environmentIntensity=scene.environmentIntensity;sc.background=new THREE.Color(0x808890);sc.add(new THREE.HemisphereLight(0xffffff,0x888888,1.2));const d=new THREE.DirectionalLight(0xffffff,2);d.position.set(4,8,6);sc.add(d);
 const cam=new THREE.PerspectiveCamera(42,1.6,.1,100);cam.layers.enable(0);
 const keys=Object.keys(wnModels).filter(k=>wnModels[k]&&wnModels[k].userData.look);window.__nodraw=false;renderer.shadowMap.enabled=false;const was=renderer.getRenderTarget();
 const cols=5,W=192,H=120;let i=0;const full=document.createElement('canvas');full.width=960;full.height=600;const fx=full.getContext('2d');
 for(const k of keys.slice(0,25)){const m=wnModels[k],g=new THREE.Group();m.updateMatrixWorld(true);m.traverse(o=>{if(o.isMesh&&o.userData.mlFar){const q=new THREE.Mesh(o.geometry,o.material);q.matrixAutoUpdate=false;q.matrix.copy(o.matrixWorld);g.add(q);}});sc.add(g);const b=new THREE.Box3().setFromObject(g),ct=b.getCenter(new THREE.Vector3());cam.position.copy(ct).add(new THREE.Vector3(9,6,11.5));cam.lookAt(ct);
  sc.updateMatrixWorld(true);cam.updateMatrixWorld();renderer.setRenderTarget(null);renderer.render(sc,cam);fx.drawImage(renderer.domElement,(i%cols)*W,Math.floor(i/cols)*H,W,H);i++;sc.remove(g);}
 return {keys,png:full.toDataURL('image/png')};});
fs.writeFileSync(process.argv[3],Buffer.from(r.png.split(',')[1],'base64'));console.log(r.keys.join(' '),'errors',s.errors.length,s.errors[0]||'');await s.browser.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
