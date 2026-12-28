const Q = quarryState(); quarryRefresh(); __put(-170,-200); state.isPracticing=true; for(const k of ['excavator','dumptruck','truck']){ } 
state.vehicles.forEach(v=>{ if(Math.hypot(v.x+250,v.z+250)<90) out.push('near '+v.kind); }); for (let i=0;i<60;i++) await C.go(1000/30);
Q.holes=quarryRowPlan(Q).map(p=>({x:p.hole.x,z:p.hole.z,d:7.3})); quarryHolesShow(); Q.shiftWork={drill:150000,drillHome:true};
quarryBusy='t'; quarryJobActive=true; let done=null; const t0=C.now, T=()=>((C.now-t0)/1000).toFixed(0);
quarryShift().then(r=>done='r '+r,e=>done='ERR '+e.stack);
let title='',shot={},ny=0,steep=0,last=null,kn=0,wasK=false,path=[]; const shotAt=async(n,x,z,y,d=5,a=0.9,h=2.6)=>{const b=(state.botRotY||0)+a; await shoot(n,[x+Math.sin(b)*d,y+h,z+Math.cos(b)*d],[x+Math.sin(state.botRotY)*.5,y+.8,z+Math.cos(state.botRotY)*.5],50);};
let fired=0;
while(!done && C.now-t0<600000 && !(Q.shiftWork&&Q.shiftWork.blasted)){ await C.go(1000/30); const t=state.moodTitle+' | '+state.speechBubble.slice(0,60); if(t!==title){title=t;out.push(T()+' s '+t+' he '+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1));}
 const p=state.botPos,y=getAnalyticalGroundHeight(p.x,p.z); if(last){const d=Math.hypot(p.x-last.x,p.z-last.z); if(d>.02&&d<1) {const s=Math.abs(y-last.y)/d; if(s>steep+.05||s>steep&&s>.6){steep=s; out.push('  slope '+s.toFixed(2)+' at '+p.x.toFixed(1)+','+p.z.toFixed(1));}}} last={x:p.x,z:p.z,y};
 const k=state.microPose==='kneel'; if(k&&!wasK){kn++; shot.kt=C.now;} wasK=k; if(k&&shot.kt&&C.now-shot.kt>1300&&!shot['k'+kn]&&kn<4){shot['k'+kn]=1; await shotAt('k'+kn,p.x,p.z,y);}
 if(!shot.pick&&title.startsWith('Charging')&&carriedObject){shot.pick=1; await shotAt('pick',p.x,p.z,y);} if(!shot.walkup&&title.startsWith('Carrying')&&p.x<-215){shot.walkup=1; await shotAt('walkup',p.x,p.z,y,7,2.4,3);} 
 if(!shot.all&&/Walking back/.test(title)){shot.all=1; const h=Q.holes[1],g=getAnalyticalGroundHeight(h.x,h.z); const rr=quarryRoadPoint(quarryBenchRoad(),QUARRY_ROAD.face-0.2,66); camera.position.set(h.x,g+3,h.z); await shoot('all',[rr.x,g+4,rr.z],[h.x,g,h.z],55);}
 if(blastFx){fired=fired||C.now; if(C.now-fired>900&&!shot.blast){shot.blast=1; await shoot('blast',[-190,22,-190],[-250,14,-250],50);} if(C.now-fired>5000&&!shot.after){shot.after=1; await shoot('after',[-190,22,-190],[-250,14,-250],50); out.push('holes '+JSON.stringify(Q.holes)+' marks '+D_());}} }
function D_(){return quarryDrill.marks.length;}
out.push(T()+' s '+done+' blasted '+(Q.shiftWork&&Q.shiftWork.blasted)+' steepest '+steep.toFixed(2)+' knelt '+kn);
