// Pictures of every Workshop machine alone on a plate at midday, with its size in metres and its triangles.
//   node scripts/machine-views.cjs <siteDir> <outDir> <part 0..n-1> <parts>   (vehicles: scripts/vehicle-views.cjs)
const path=require('path'),fs=require('fs');const {serve,boot}=require('./perf-lib.cjs');
const [SITE,OUT,I,N]=process.argv.slice(2);
(async()=>{fs.mkdirSync(OUT,{recursive:true});const srv=await serve(path.resolve(SITE));const {browser,page,errors}=await boot(srv,{level:'high',nodraw:true,settle:800});
await page.evaluate(()=>{renderWorld=()=>{}});
const list=await page.evaluate(()=>Object.entries(WORKSHOP_MACHINES).map(([k,m])=>({k,label:m.label||m.name||k,floor:m.floor,building:m.building||'shop',size:m.size,g:!!m.group,keys:Object.keys(m).join()})));
if(I==='0')fs.writeFileSync(path.join(OUT,'list.json'),JSON.stringify(list,null,1));
const mine=list.filter((_,i)=>i%N==I);
for(const m of mine){const r=await page.evaluate(async k=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const m=WORKSHOP_MACHINES[k];let g=m.group||(typeof m.model==='function'?m.model(m):null);if(g&&g.group)g=g.group;if(!g||!g.isObject3D)return{err:'no group'};
 for(let i=0;i<8;i++){if(typeof vglbTick==='function')vglbTick();await wait(60)}
 g.updateMatrixWorld(true);let meshes=0,tris=0,glb=false;g.traverse(o=>{if(o.userData&&(o.userData.vglb||o.userData.glb||o.userData.real))glb=true;if(o.isMesh&&o.geometry){meshes++;const q=o.geometry;tris+=(q.index?q.index.count:q.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});
 const c0=g.clone(true);c0.position.set(0,0,0);c0.rotation.set(0,0,0);c0.visible=true;c0.traverse(o=>{if(o.isLight)o.visible=false});const h=new THREE.Scene();h.background=new THREE.Color(0xb8c6d2);h.environment=scene.environment;h.add(c0);h.updateMatrixWorld(true);
 const b=new THREE.Box3();c0.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),R=s.length()/2;
 const p=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x9a9a94,roughness:.95}));p.position.y=b.min.y-0.002;h.add(p,new THREE.HemisphereLight(0xffffff,0x8a8a80,1.2));const l=new THREE.DirectionalLight(0xffffff,2);l.position.set(3,6,5);h.add(l);
 window.__nodraw=false;renderer.setPixelRatio(1);renderer.setSize(480,360,false);renderer.setRenderTarget(null);const cam=new THREE.PerspectiveCamera(30,4/3,.02,300);const d=new THREE.Vector3(.55,.38,1).normalize();cam.position.copy(c).addScaledVector(d,R*3.6);cam.lookAt(c);cam.updateMatrixWorld();renderer.render(h,cam);
 const q=document.createElement('canvas');q.width=480;q.height=360;q.getContext('2d').drawImage(renderer.domElement,0,0);window.__nodraw=true;return{meshes,tris:Math.round(tris),glb,m:[s.x,s.y,s.z].map(v=>+(v/1.6).toFixed(2)),u:q.toDataURL('image/jpeg',.9)}},m.k).catch(e=>({err:String(e).slice(0,160)}));
 if(r.u){fs.writeFileSync(path.join(OUT,m.k+'.jpg'),Buffer.from(r.u.split(',')[1],'base64'));delete r.u}console.log(JSON.stringify({k:m.k,label:m.label,...r}))}
console.log('errors',errors.length,errors.slice(0,2).join('|'));await browser.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
