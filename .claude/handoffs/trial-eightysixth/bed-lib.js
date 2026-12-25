// he goes to bed by himself with the skin on; then measured
window.__go=async s=>{for(let i=0;i<s*30;i++)await C.go(1000/30);};
window.__up=async()=>{if(state.isSleeping||state.currentLocKey==='bed'){state.health=100;if(state.sleepRec)state.sleepRec.doneMin=1e6;for(let i=0;i<60&&(state.isSleeping||state.isPracticing);i++)await __go(1);await __go(6);}};
window.__bed=async(id,secs=14)=>{await __up();const b=HOUSE.bedLie,q=HOUSE.bedSide;
 state.skins={owned:[id],equipped:id,purchases:[]};keloWearSoon(id);for(let i=0;i<200&&keloSkinBuilt.skin!==id;i++)await __go(.2);
 state.health=30;state.currentLocKey='custom';state.botPos={x:q.x,z:q.z};state.targetPos={...state.botPos};await __go(1);goToSleep('Sleepy').then(()=>{});
 for(let i=0;i<60&&state.currentLocKey!=='bed';i++)await __go(.5);await __go(secs);};
window.__gap=()=>{const P=softRests.find(p=>p.name==='bed'),L=P.live;if(!L)return 'no live';softRestBody(P,L);const top=new Float32Array(L.top.length).fill(-1e9),c=SOFT_REST.cell;
 L.parts.forEach(q=>{const g=q.o.geometry,p=g.attributes.position,A=new Float32Array(p.count*3),M=new THREE.Matrix4().copy(P.root.matrixWorld).invert().multiply(q.o.matrixWorld),v=new THREE.Vector3();for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(M).toArray(A,i*3);softRestCells(L,A,g.index?g.index.array:null,g.index?g.index.count:p.count,(k,y)=>{if(y>top[k])top[k]=y;});});
 const b=HOUSE.bedLie,out=[];keloHead.updateWorldMatrix(true,false);const neck=keloHead.getWorldPosition(new THREE.Vector3()).z-HOUSE.z;
 for(let j=0;j<L.nz;j++){const z=L.z0+j*c;if(z>neck+0.75)break;let g=9,lo=9,t=-9,deep=-9;for(let i=0;i<L.nx;i++){const k=j*L.nx+i,x=L.x0+i*c+HOUSE.x-b.x;if(Math.abs(x)>0.45||L.low[k]>5||top[k]<-5)continue;const e=L.low[k]-top[k];if(e<g)g=e;if(-e>deep)deep=-e;lo=Math.min(lo,L.low[k]);t=Math.max(t,top[k]);}if(g<9)out.push([+(z-neck).toFixed(2),+(g*100).toFixed(1),+((lo-HOUSE.floorY)*100).toFixed(0)]);}
 let hb=9;const v=new THREE.Vector3();keloGroup.traverse(o=>{for(let p=o;p;p=p.parent)if(!p.visible)return;if(!o.isMesh||!o.geometry.attributes.position||o.material.depthWrite===false)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y<b.floor+1.4&&v.z-b.head<hb)hb=v.z-b.head;}});
 return {skin:keloSkinBuilt.skin,tilt:+((keloSkinRig.bedTilt||0)*57.3).toFixed(1),down:+(keloSkinRig.bedDown||0).toFixed(2),board_cm:+(hb*100).toFixed(1),shoulderHead:+Math.max(...out.filter(o=>o[0]<=0.12).map(o=>o[1])).toFixed(1),rows:out.map(o=>o.join('/')).join(' ')};};
window.__shots=async(n)=>{const b=HOUSE.bedLie;await __pic(n+'-s',[b.x+2.35,b.y+0.62,b.hipZ-0.35],[b.x,b.y+0.12,b.hipZ-0.62]);await __pic(n+'-f',[b.x+0.5,b.y+1.5,b.hipZ+1.7],[b.x,b.y+0.05,b.hipZ-0.55]);};
return 'lib';
