// Item models: a sheet of items at life size with size, meshes, triangles. node scripts/item-probes/sheet.cjs _site 8982 out.jpg names.txt 8  (one name a line)
// contact sheet: node sheet.cjs <site> <port> <out.jpg> <namesfile> [cols]
const {boot}=require('./boot.cjs'),fs=require('fs');const [,,ROOT,PORT,OUT,NF,COLS=8]=process.argv;
(async()=>{const g=await boot({root:ROOT,port:+PORT,w:640,h:400});const p=g.page;const names=fs.readFileSync(NF,'utf8').split('\n').map(s=>s.trim()).filter(Boolean);
 const r=await p.evaluate(async({names,cols})=>{window.renderWorld=()=>{};window.decideNextAction=async()=>{};await Promise.all(names.map(n=>preloadRealModel(n)));
  const S=230,H=S+34,rows=Math.ceil(names.length/cols),cv=document.createElement('canvas');cv.width=cols*S;cv.height=rows*H;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.font='11px sans-serif';const info=[];
  const sc=new THREE.Scene();sc.background=new THREE.Color(0xb9c4cc);sc.environment=scene.environment;sc.add(new THREE.HemisphereLight(0xffffff,0x887766,1.1));const d=new THREE.DirectionalLight(0xffffff,2.2);d.position.set(3,6,5);sc.add(d);
  const cam=new THREE.PerspectiveCamera(28,1,.01,200);const osz=renderer.getSize(new THREE.Vector2());renderer.setPixelRatio(1);renderer.setSize(S,S,false);
  for(let i=0;i<names.length;i++){const n=names[i];let m;try{m=n.startsWith('js:')?eval(n.slice(3)):buildItemModel3D(n,{label:false})}catch(e){info.push([n,e.message]);continue}
   const pend=realModelsPending(m);if(pend)await pend;const h=new THREE.Group();h.add(m);if(m.scale.x===1&&!n.startsWith('js:'))lifeSize(m);sc.add(h);h.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(h),s=b.getSize(new THREE.Vector3()),q=b.getCenter(new THREE.Vector3()),R=s.length()/2||.1;
   cam.position.set(q.x+R*2.1,q.y+R*1.7,q.z+R*3.6);cam.lookAt(q);let me=0,tri=0;h.traverse(o=>{if(o.isMesh){o.frustumCulled=false;me++;tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3}});
   renderer.render(sc,cam);c.drawImage(renderer.domElement,(i%cols)*S,Math.floor(i/cols)*H,S,S);c.fillStyle='#000';c.fillText(n.replace(/^js:/,'').slice(0,38),(i%cols)*S+3,Math.floor(i/cols)*H+S+12);c.fillText(s.toArray().map(v=>(v/1.6).toFixed(2)).join('x')+'m '+me+'me '+Math.round(tri)+'t '+(m.userData.realModelFile?'GLB':''),(i%cols)*S+3,Math.floor(i/cols)*H+S+26);sc.remove(h)}
  return {img:cv.toDataURL('image/jpeg',.85),info}},{names,cols:+COLS});
 fs.writeFileSync(OUT,Buffer.from(r.img.split(',')[1],'base64'));console.log(r.info,g.errors);await g.close()})().catch(e=>{console.log(e.message);process.exit(1)});
