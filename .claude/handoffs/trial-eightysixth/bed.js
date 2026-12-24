const go=async s=>{for(let i=0;i<s*30;i++)await C.go(1000/30);};const H=HOUSE,s={x:H.x,z:H.z+H.d/2+5};
state.botPos={...s};state.targetPos={...s};await go(.5);goToSleep('Sleepy').then(()=>{});
for(let i=0;i<120&&state.currentLocKey!=='bed';i++)await go(1);const out=[],b=H.bedLie;let k=0;
for(const t of [12,30,60]){await go(t-k);k=t;const g=keloGroup,h=n=>g.worldToLocal((n==='l'?keloLeftHand:keloRightHand).getWorldPosition(new THREE.Vector3())).toArray().map(q=>+q.toFixed(2));
 out.push([t,keloSkinBuilt.skin,'asleep '+state.isSleeping,'clip '+(keloClip.cur&&keloClip.cur.A.name),'reach '+Boolean(keloReach.fn),'hands l '+h('l')+' r '+h('r')]);
 await __pic(L+'-'+t,[b.x+2.35,b.y+0.62,b.hipZ-0.35],[b.x,b.y+0.12,b.hipZ-0.62]);}
return JSON.stringify(out);
