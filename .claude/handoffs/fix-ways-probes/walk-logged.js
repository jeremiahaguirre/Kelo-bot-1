snowOnDeliberateWalk=async()=>false;state.isBusy=true;const out=[];let tp=state.targetPos,log=[],bz=state.isBusy;const who=()=>new Error().stack.split('\n').slice(3,7).map(l=>(l.trim().split(' ')[1]||'').replace(/^.*\//,'')).filter(n=>!/^http|js:/.test(n)).join('<');
Object.defineProperty(state,'targetPos',{get:()=>tp,set:v=>{log.push('to '+r1(v.x)+','+r1(v.z)+' by '+who());tp=v}});Object.defineProperty(state,'isBusy',{get:()=>bz,set:v=>{if(v!==bz)log.push('busy '+v+' by '+who()+' ['+state.moodTitle+']');bz=v}});
const p={id:'g',name:'g',bom:{...BOM_TEMPLATES.greenhouse,templateKey:'greenhouse'},status:'building',site:{x:-38.9,z:8.1,rotY:0,name:'the spot'}};
for(const [sx,sz] of [[-9.5,-8.5],[1.3,7],[-30,3],[30,2]])for(const which of ['stand','inspect']){
 state.botPos.x=sx;state.botPos.z=sz;state.targetPos={x:sx,z:sz};await step(()=>false,1);
 const to=which==='stand'?stepWorkSpot(p,p.bom.subs[0],{verb:'fit'}).pos:buildStandAt(p.site,.8,1.8,3.4);
 state.walkBlocked=null;const t0=vt;worst=0;log=[];const w=walkThere(to,'the build');let f=false;w.then(()=>f=true);const ok=await step(()=>f,250);
 out.push([which,[sx,sz],'to',r1(to.x),r1(to.z),ok===true?await w:ok,'game s',r1((vt-t0)/1000),'end',r1(state.botPos.x),r1(state.botPos.z),'LOG',log.filter(l=>!/^to .*by walkThere</.test(l)||1).slice(0,6).join(' ; ')].join(' '));}
return out;
