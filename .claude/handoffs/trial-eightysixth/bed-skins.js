const go=async s=>{for(let i=0;i<s*30;i++)await C.go(1000/30);};const H=HOUSE,s={x:H.x,z:H.z+H.d/2+5};
state.botPos={...s};state.targetPos={...s};await go(.5);let done=false;goToSleep('Sleepy').then(()=>{done=true;});
for(let i=0;i<120&&state.currentLocKey!=='bed';i++)await go(1);await go(12);const out=[];
for(const id of ['classic','ember']){state.sleepRec&&(state.sleepRec.doneMin=0);state.skins={owned:[id],equipped:id,purchases:[]};keloWearSoon(id);for(let i=0;i<200&&keloSkinBuilt.skin!==id;i++)await go(.2);await go(6);
 const b=H.bedLie,h=keloHead.getWorldPosition(new THREE.Vector3());
 out.push([id,keloSkinBuilt.skin,'asleep '+state.isSleeping,'head '+h.toArray().map(q=>q.toFixed(2)),'bed '+JSON.stringify(b),'hour '+worldNow().hour.toFixed(2),'tilt '+(((keloSkinRig&&keloSkinRig.bedTilt)||0)*57.3).toFixed(1),done]);
 await __pic(L+'-'+id+'-c',[b.x+2.35,b.y+0.62,b.hipZ-0.35],[b.x,b.y+0.12,b.hipZ-0.62]);}
return JSON.stringify(out.map(o=>o.slice(1,4).concat(o.slice(5))));
