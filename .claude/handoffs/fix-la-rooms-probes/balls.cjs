// Every mesh whose culling ball or box does not hold its own geometry. WHERE=home or la, SITE=_site node balls.cjs
const {open}=require('../fix-ws-explore-probes/lib.cjs');
const path=require('path');
(async()=>{
 const g=await open({root:path.resolve(process.env.SITE||'_site'),port:+(process.env.PORT||8961),w:320,h:180});const p=g.page;
 await p.evaluate(()=>{ window.__balls=(tag)=>{
  scene.updateMatrixWorld(true);const out=[],v=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Vector3();let n=0,inst=0,un=0,nob=0;
  const name=o=>{const a=[];for(let x=o;x&&!x.isScene&&a.length<5;x=x.parent)a.push(x.name||x.userData.kind||x.type);return a.join('<')};
  scene.traverse(o=>{ if(!o.isMesh&&!o.isLine&&!o.isPoints)return; const ge=o.geometry,pos=ge&&ge.attributes.position;if(!pos)return; n++;
   if(!o.frustumCulled){un++;return}
   const own=o.boundingSphere!==undefined; const s=own?o.boundingSphere:ge.boundingSphere; if(!s){nob++;return}
   let worst=0,far=null,box=0; const lo=ge.drawRange.start,hi=Math.min(ge.index?ge.index.count:pos.count,lo+ge.drawRange.count);
   const B=own?o.boundingBox:ge.boundingBox; const chk=()=>{const d=v.distanceTo(s.center)-Math.max(0,s.radius);if(d>worst||Number.isNaN(d)){worst=Number.isNaN(d)?1e9:d;far=v.toArray().map(a=>+a.toFixed(1))} if(B&&!B.isEmpty()){box=Math.max(box,B.distanceToPoint(v))}};
   if(o.isInstancedMesh){inst++; const step=Math.max(1,Math.floor(pos.count/200)); for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const e=m.elements;if(Math.abs(e[0])+Math.abs(e[1])+Math.abs(e[2])+Math.abs(e[5])+Math.abs(e[4])+Math.abs(e[6])<1e-4)continue; for(let j=0;j<pos.count;j+=step){v.fromBufferAttribute(pos,j).applyMatrix4(m);chk()}}}
   else if(o.isSkinnedMesh){const step=Math.max(1,Math.floor(pos.count/1500));for(let j=0;j<pos.count;j+=step){o.getVertexPosition(j,v);chk()}}
   else {const step=Math.max(1,Math.floor((hi-lo)/20000));for(let j=lo;j<hi;j+=step){const k=ge.index?ge.index.getX(j):j;if(o.morphTargetInfluences)o.getVertexPosition(k,v);else v.fromBufferAttribute(pos,k);chk()}}
   const sc=o.matrixWorld.getMaxScaleOnAxis(); worst*=sc;box*=sc;
   if(worst>0.05||box>0.05){let vis=true;for(let x=o;x;x=x.parent)if(!x.visible)vis=false; out.push({tag,n:name(o),t:o.isInstancedMesh?'inst'+o.count:o.isSkinnedMesh?'skin':o.type,off:+worst.toFixed(2),box:+box.toFixed(2),r:+(s.radius*sc).toFixed(2),vis,far,c:s.center.toArray().map(a=>+a.toFixed(1))})}
  }); return {tag,n,inst,un,nob,out}; }});
 const show=r=>{console.log('== '+r.tag,'meshes',r.n,'inst',r.inst,'never culled',r.un,'no ball',r.nob,'BAD',r.out.length);const by={};r.out.sort((a,b)=>Math.max(b.off,b.box)-Math.max(a.off,a.box)).forEach(o=>{const k=o.n+o.t;(by[k]=by[k]||{...o,k:0}).k++});Object.values(by).slice(0,45).forEach(o=>console.log(o.k,o.n.slice(0,110),o.t,'off',o.off,'box',o.box,'r',o.r,o.vis?'':'hidden',JSON.stringify(o.far),JSON.stringify(o.c)))};
 if((process.env.WHERE||'home')==='home'){ await p.waitForFunction(()=>realModelQueue.length===0&&renderer.info.render.frame>20,null,{timeout:60000}); await p.waitForTimeout(15000); show(await p.evaluate(()=>__balls('home'))); }
 else { await p.evaluate(async()=>{state.isBusy=true;await ensureLaLoaded();laSetUnlocked(true,'test');laSceneEnter();});
  await p.waitForFunction(()=>typeof laWorld!=='undefined'&&laWorld&&laWorld.shops,null,{timeout:90000}); await p.waitForTimeout(25000); show(await p.evaluate(()=>__balls('la'))); }
 console.log('errors',g.errors.length,g.errors.slice(0,3)); await g.close();
})().catch(e=>{console.log('FATAL',e.stack);process.exit(1)});
