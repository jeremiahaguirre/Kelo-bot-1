const out={};{const m=document.querySelector('meta[name="kelo-la-bundle"]');await new Promise((r,j)=>{const e=document.createElement('script');e.src=m.content;e.onload=r;e.onerror=r;document.head.appendChild(e)})}
await step(()=>false,1);const V=()=>new THREE.Vector3();state.isBusy=true;
const palm=h=>h.localToWorld(V().set(-(h.userData.side||1)*0.024,-KELO_PALM,0));
const stat=a=>{a=a.filter(Number.isFinite).sort((p,q)=>p-q);return {n:a.length,min:a[0],med:a[a.length>>1],p95:a[a.length*.95|0],max:a[a.length-1]}};
const cm=v=>Math.round(v/1.6*1000)/10;
state.botPos.x=-30;state.botPos.z=2;state.targetPos={x:-30,z:2};await step(()=>false,3);
// 1 the airplane pushed by its tail
try{
 const v={id:'pl1',name:'Home-built ultralight airplane',kind:'plane',x:-33,z:-4,rotY:0,fuel:100};state.vehicles.push(v);renderVehicles3D();for(let i=0;i<60&&!vehicleMeshes.pl1;i++)await step(()=>false,.5);
 await new Promise(r=>RR(r));await step(()=>false,2);
 const L=[],R=[],J=[];let on=false,lp=null;const rc=new THREE.Raycaster();
 const near=p=>{let d=9;const m=vehicleMeshes.pl1;m.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry.attributes.position)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const c=g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);if(c.distanceTo(p)>d+g.boundingSphere.radius*o.getWorldScale(V()).x)return;const P=g.attributes.position,I=g.index,q=o.worldToLocal(p.clone()),s=o.getWorldScale(V()).x,T=new THREE.Triangle(),c2=V();const n=I?I.count:P.count;for(let i=0;i<n;i+=3){const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,e=I?I.getX(i+2):i+2;T.a.fromBufferAttribute(P,a);T.b.fromBufferAttribute(P,b);T.c.fromBufferAttribute(P,e);T.closestPointToPoint(q,c2);const x=c2.distanceTo(q)*s;if(x<d)d=x}});return d};
 let k=0;worst=0;const p=pushPlane(v,{x:-29,z:-4},'Rolling the plane out');let fin=false;p.then(()=>fin=true);const x0=v.x;
 await step(()=>{if(v.x!==x0&&!fin&&k++%4===0){keloGroup.updateMatrixWorld(true);L.push(cm(near(palm(keloLeftHand))));R.push(cm(near(palm(keloRightHand))));}return fin},120);
 {const b=new THREE.Box3().setFromObject(vehicleMeshes.pl1);out.where={plane:[v.x,v.z,v.rotY],mesh:vehicleMeshes.pl1.position.toArray().map(r1),box:[b.min.toArray().map(r1),b.max.toArray().map(r1)],kelo:keloGroup.position.toArray().map(r1),bot:[r1(state.botPos.x),r1(state.botPos.z)],lp:palm(keloLeftHand).toArray().map(r1)}}out.airplane={leftCm:stat(L),rightCm:stat(R),moved:v.x-x0,at:planeHoldOf.get('pl1')||null,worstFrame:r1(worst)};
 L.length=R.length=0;k=0;let fn2=false;const t2=turnPlaneTo(v,1.2,'Lining up');t2.then(()=>fn2=true);const r0=v.rotY;let jl=null,jm=0;worst=0;
 await step(()=>{const q=palm(keloRightHand);if(jl)jm=Math.max(jm,cm(q.distanceTo(jl)));jl=q;if(Math.abs(v.rotY-r0)>1e-4&&!fn2&&k++%4===0){keloGroup.updateMatrixWorld(true);L.push(cm(near(palm(keloLeftHand))));R.push(cm(near(palm(keloRightHand))));}return fn2},120);
 out.turning={leftCm:stat(L),rightCm:stat(R),biggestHandStepCm:jm,worstFrame:r1(worst)};
}catch(e){out.airplane='error '+e.message}
// 2 the cruiser's saddle: the bike set down where he stands for it
try{
 setCarriedObject&&setCarriedObject(null);if(typeof clearKeloReach==='function')clearKeloReach();await step(()=>false,3);
 const PU=1.6,bike=new THREE.Group(),node=(n,x,y)=>{const q=new THREE.Group();q.name=n;q.position.set(x*PU,y*PU,0);bike.add(q);return q};node('SeatPost',-0.1496,.56);node('FrontWheel',.53,.305);node('RearWheel',-.53,.305);node('Crank',-.02,.27);node('Steer',.38,.68);
 const yaw=keloGroup.rotation.y;bike.rotation.y=yaw-Math.PI/2;bike.position.copy(keloGroup.position).add(V().set(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(.25*PU));scene.add(bike);
 for(const [name,to] of [['down to his height',LA_CRUISE.fit],['back up',LA_CRUISE.postAt]]){
  const H=[],SL=[];const k0=keloGroup.position.clone(),b0=state.targetPos;const from=laCruisePostTop(bike);let fin=false,moving=false;const p=laCruiseAdjust(bike,to);p.then(()=>fin=true,e=>{fin=true;out.err=e.message});
  await step(()=>{const top=laCruisePostTop(bike);if(Math.abs(top-from)>1e-4&&!fin&&Math.abs(top-to)>1e-4){keloGroup.updateMatrixWorld(true);H.push(cm(palm(keloRightHand).distanceTo(laCruiseSaddle(bike,V()))))}return fin},20);
  out['saddle '+name]={rightPalmCm:stat(H),from,to,walked:cm(keloGroup.position.distanceTo(k0)),target:[r1(b0.x),r1(b0.z),r1(state.targetPos.x),r1(state.targetPos.z)],mood:state.moodTitle};await step(()=>false,1);}
}catch(e){out.saddle='error '+e.message}
return out;
