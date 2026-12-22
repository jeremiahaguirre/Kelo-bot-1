state.isBusy=true;const out=[];const p={id:'g',name:'g',bom:{...BOM_TEMPLATES.greenhouse,templateKey:'greenhouse'},status:'building',site:{x:-38.9,z:8.1,rotY:0,name:'the spot'}};
for(const [sx,sz] of [[-9.5,-8.5],[1.3,7],[-30,3],[30,2]])for(const which of ['stand','inspect']){
 state.botPos.x=sx;state.botPos.z=sz;state.targetPos={x:sx,z:sz};await step(()=>false,1);
 const to=which==='stand'?stepWorkSpot(p,p.bom.subs[0],{verb:'fit'}).pos:buildStandAt(p.site,.8,1.8,3.4);
 state.walkBlocked=null;const t0=vt;worst=0;const w=walkThere(to,'the build');let f=false;w.then(()=>f=true);const ok=await step(()=>f,250);
 out.push([which,[sx,sz],'to',r1(to.x),r1(to.z),ok===true?await w:ok,'game s',r1((vt-t0)/1000),'end',r1(state.botPos.x),r1(state.botPos.z),'worst frame ms',r1(worst)].join(' '));}
return out;
