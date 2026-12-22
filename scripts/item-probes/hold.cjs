// Item models: what he holds, next to him. NODE_PATH=$(npm root -g) node scripts/item-probes/hold.cjs _site 8981 out.jpg "A sturdy shovel|A fishing rod"
// Prints each palm's distance to the nearest vertex (coarse on big flat models), the longest world-box side and the scale it is held at. Standing still only.
// node hold.cjs <site> <port> <out.jpg> names|... [both]   (both: from the front and from his side, two small pictures an item)
const {boot}=require('./boot.cjs'),fs=require('fs');const [,,ROOT,PORT,OUT,N,BOTH]=process.argv;const names=N.split('|');
(async()=>{const g=await boot({root:ROOT,port:+PORT,w:480,h:300});const p=g.page;
await p.evaluate(()=>{window.decideNextAction=async()=>{};window.keloExploreToDiscover=()=>{};ensureCalendar();state.calendar.startHour=13.2-(Date.now()-state.calendar.epoch)/WORLD_DAY_MS*24;applyTimeOfDay();window.renderWorld=()=>{}});
const r=await p.evaluate(async([names,both])=>{const S=both?190:300,W=both?2:1,cols=Math.min(both?5:4,names.length),rows=Math.ceil(names.length/cols),cv=document.createElement('canvas');cv.width=cols*S*W;cv.height=rows*(S+30);const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.font='12px sans-serif';const cam=new THREE.PerspectiveCamera(34,1,.1,900),out=[];
 await Promise.all(names.map(n=>preloadRealModel(n)));
 for(let i=0;i<names.length;i++){state.targetPos={x:-14,z:-50};state.botPos={x:-14,z:-50};state.botRotY=0;state.isBusy=true;state.isWalking=false;
  const m=buildItemModel3D(names[i],{label:false});const pd=realModelsPending(m);if(pd)await pd;setCarriedObject(null,0,{stow:true});setCarriedObject(m,0,{inHand:true});
  for(let k=0;k<45;k++){state.targetPos={x:-14,z:-50};state.botPos={x:-14,z:-50};await new Promise(r=>requestAnimationFrame(r))}
  keloGroup.updateMatrixWorld(true);const q=keloGroup.position,f=new THREE.Vector3(Math.sin(keloGroup.rotation.y),0,Math.cos(keloGroup.rotation.y)),side=new THREE.Vector3(f.z,0,-f.x);
  for(let e=0;e<W;e++){const a=both?(e?.35:5.6):5,b=both?(e?5.6:.35):3.4;cam.position.set(q.x+f.x*a+side.x*b,q.y+(both?1.9:2.6),q.z+f.z*a+side.z*b);cam.lookAt(q.x,q.y+(both?1.3:1.5),q.z);cam.updateMatrixWorld(true);renderer.setPixelRatio(1);renderer.setSize(S,S,false);renderer.render(scene,cam);renderer.render(scene,cam);
  c.drawImage(renderer.domElement,((i%cols)*W+e)*S,Math.floor(i/cols)*(S+30),S,S)}
  const box=new THREE.Box3().setFromObject(m,true),sz=box.getSize(new THREE.Vector3());const d=h=>{const w=h.getWorldPosition(new THREE.Vector3());let best=9;const v=new THREE.Vector3();m.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);const e=v.distanceTo(w);if(e<best)best=e}});return best/1.6};
  const row=[names[i],'L '+(d(keloLeftHand)*100).toFixed(0)+'cm R '+(d(keloRightHand)*100).toFixed(0)+'cm','longest '+(Math.max(...sz.toArray())/1.6).toFixed(2)+'m scale '+m.scale.x.toFixed(2)];out.push(row.join(' | '));c.fillStyle='#000';c.fillText(row[0].slice(0,42),(i%cols)*S*W+4,Math.floor(i/cols)*(S+30)+S+12);c.fillText(row[1]+' '+row[2],(i%cols)*S*W+4,Math.floor(i/cols)*(S+30)+S+26)}
 return{img:cv.toDataURL('image/jpeg',.88),out}},[names,BOTH==='both']);
fs.writeFileSync(OUT,Buffer.from(r.img.split(',')[1],'base64'));console.log(r.out.join('\n'),'errors',g.errors.length,g.errors[0]||'');await g.close()})().catch(e=>{console.log(e.message);process.exit(1)});
