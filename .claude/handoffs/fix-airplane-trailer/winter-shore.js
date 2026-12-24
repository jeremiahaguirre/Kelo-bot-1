if(typeof decideNextAction==='function')decideNextAction=async()=>{};
const shots={},cam=new THREE.PerspectiveCamera(50,16/9,0.5,2500),rt=[renderer.domElement.width,renderer.domElement.height],pr=renderer.getPixelRatio();
const shot=(n,p,t)=>{cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();renderer.setPixelRatio(1);renderer.setSize(1200,675,false);renderer.render(scene,cam);shots['w-'+n]=renderer.domElement.toDataURL('image/png')};
state.calendar={epoch:Date.now(),startDayOfYear:15,startHour:12};await new Promise(r=>setTimeout(r,5000));SEASON_SNOW.value=1;applySeasonLook();await new Promise(r=>setTimeout(r,2000));
shot('ground',[24,9,22],[24,0,4]);shot('counter',[23,3,9],[21,0.5,3]);
const c=[];scene.traverse(o=>{if(!o.isInstancedMesh&&!o.isMesh)return;const n=(o.name||'')+'|'+(o.userData.fx||'');if(o.isInstancedMesh){const m=new THREE.Matrix4();let k=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);const x=m.elements[12],z=m.elements[14];if(x>18&&x<26&&z>0&&z<9)k++}if(k)c.push(n+':'+k+' vis '+o.visible)}});
renderer.setPixelRatio(pr);renderer.setSize(rt[0],rt[1],false);
return {c,shots};
