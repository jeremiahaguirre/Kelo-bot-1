(lineNewGame(), LINE_ORDER.forEach(k => { lineRecord()[k] = { at: "placed" }; }), lineShow(), wait(1500).then(async()=>{ let out={}; await goIntoWorkshop({title:'look',stops:[{floor:1,stand:null,act:async()=>{ await wait(1500);
 const S=WORKSHOP_SITE, y=wsGroup.position.y+WS_F1, R=hvyRt, own=[keloGroup,lineTruckObj,R.jack,R.tug,R.pairs.l,R.pairs.r].filter(Boolean), C=0.05;
 out.C=C; out.rows=[]; const N=Math.round(16/C), M=Math.round(15/C), f0=solid.foot; solid.foot=0.06;
 for(let j=0;j<M;j++){let s='';const Z=S.z-7.5+(j+.5)*C;for(let i=0;i<N;i++){const X=S.x-8+(i+.5)*C,L=solidNear(X-.05,y+.06,Z-.05,X+.05,y+1.75,Z+.05,own);s+=L.length&&solidRoom(L,X,Z,y,0.03).r?'#':'.';}out.rows.push(s);if(j%6===5)await wait(20);} solid.foot=f0;
 const box=o=>{o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),p=o.getWorldPosition(new THREE.Vector3());return [b.min.x-p.x,b.max.x-p.x,b.min.z-p.z,b.max.z-p.z,b.min.y-p.y,b.max.y-p.y].map(v=>+v.toFixed(3));};
 const g=new THREE.Group();scene.add(g);out.box={};
 for(const [n,q] of [['l',0],['l',HVY.reflow.reach],['l',HVY.pnp.reach],['r',0]]){const o=R.pairs[n],p={x:0,z:0,h:0,q};for(const t of [0,1]){hvyPairPose(o,p,1,t);out.box[n+'-q'+q+(t?'-tipped':'')]=box(o);}out['he-'+n+q]=hvyHe(n,p);}
 hvyTugPose(R.tug,{x:0,z:0,h:0},1);out.box.tug=box(R.tug);out['he-tug']=hvyHe('tug',{x:0,z:0,h:0}); hvyPairPose(R.pairs.l,HVY_HOME.l,1);hvyPairPose(R.pairs.r,HVY_HOME.r,1);
 lineTruckObj.rotation.set(0,Math.PI,0);out.box.truckHeel=box(lineTruckObj);out['truck']=lineRollAt('pcbmill',{x:0,z:0,h:0});
 out.jack=(hvyJackPose(R.jack,{f:1,x:0,z:0,h:0}),box(R.jack));out.sizes=LINE_ORDER.map(k=>[k,smtSize(k).w,smtSize(k).d]);
 return true; }}]}); return out; }))
