import sys
t=open('keep.tpl.js').read()
bar="const BAR=[['grader',-3],['dozer',3.2],['paver',9],['mixer',-9]]; const across=(x,z,h)=>BAR.forEach(([k,o])=>{const v=V(k); put(v,x+Math.cos(h)*o,z-Math.sin(h)*o,h+Math.PI/2);}); const away=()=>BAR.forEach(([k],i)=>put(V(k),-40+i*9,-155,0)); const when=async(f,g)=>{while(!f())await wait(200);g();};"
D="driveVehicle(V('pickup'),{x:62,z:-100},'Out to the far site')"
M={
 'free':("",D),
 'road':(bar+"when(()=>state.riding&&state.botPos.x>50,()=>{across(65,-30,0);out.push(T()+' SHUT 65,-30');});",D),
 'p30':(bar+"when(()=>state.riding&&state.botPos.x>50,async()=>{across(65,-30,0);out.push(T()+' SHUT 65,-30');await wait(30000);away();out.push(T()+' OPEN');});",D),
}
for k,(p,g) in M.items(): open('kp-%s.js'%k,'w').write(t.replace('@MODE@',k).replace('@PUT@',p).replace('@GO@','return '+g))
wall="const W=[],WM=[]; const keepW=()=>{ if(wOn){ const miss=W.filter(o=>!worldObstacles.includes(o)); if(miss.length) worldObstacles=worldObstacles.concat(miss);} }; { const f1=drvWayAsk; drvWayAsk=function(...a){keepW();return f1.apply(this,a);}; const f2=articRoom; articRoom=function(...a){keepW();return f2.apply(this,a);}; const f3=findPath; findPath=function(...a){keepW();return f3.apply(this,a);}; } let wOn=true; const wallTag='@TAG@'; const wall=(a)=>{ for(const [x,z,hw,hd] of a){ const o=obstacleBox(x,z,hw,hd,wallTag?{parkedMachine:wallTag}:{building:'bar'}); W.push(o); const m=new THREE.Mesh(new THREE.BoxGeometry(hw*2,2.2,hd*2),new THREE.MeshStandardMaterial({color:0xcc4422})); m.position.set(x,getAnalyticalGroundHeight(x,z)+1,z); m.name='bar'; if(wallTag)m.userData.vsVehicle=true; scene.add(m); obstacleVersion++; WM.push(m); m.userData.vsVehicle=true;} }; setInterval(()=>{ if(wOn){ const miss=W.filter(o=>!worldObstacles.includes(o)); if(miss.length) worldObstacles=worldObstacles.concat(miss);} },100); const open=()=>{ wOn=false; obstacleVersion++; worldObstacles=worldObstacles.filter(o=>!W.includes(o)); WM.forEach(m=>scene.remove(m)); }; const ring=(x,z,r)=>wall([[x-r,z,0.6,r],[x+r,z,0.6,r],[x,z-r,r,0.6],[x,z+r,r,0.6]]); const when=async(f,g)=>{while(!f())await wait(200);g();};"
def add(k,p,g,tag=''): open('kp-%s.js'%k,'w').write(t.replace('@MODE@',k).replace('@PUT@',p.replace('@TAG@',tag)).replace('@GO@','return '+g))
shut=wall+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(62,-100,17);out.push(T()+' SHUT');await wait(120000);open();out.push(T()+' OPEN');});"
add('shut2',shut,D)
add('shut0',wall+"ring(62,-100,17);out.push('SHUT from the start');when(()=>state.riding,async()=>{await wait(120000);open();out.push(T()+' OPEN');});",D,'m9')
add('never',wall+"ring(62,-100,17);",D)
# long way: the road and all beside it shut at z -55 from the west end of the grid to x 88
add('long30',wall+"when(()=>state.riding&&state.botPos.x>50,async()=>{wall([[66,-52,24,0.6]]);out.push(T()+' SHUT');await wait(30000);open();out.push(T()+' OPEN');});",D,'m9')
add('long',wall+"when(()=>state.riding&&state.botPos.x>50,async()=>{wall([[66,-52,24,0.6]]);out.push(T()+' SHUT');});",D,'m9')
# his own machine in the only gap
add('own',bar.replace('const when','const when0')+wall+"wall([[62,-117,17,0.6],[45,-100,0.6,17],[79,-100,0.6,17],[52,-83,6.5,0.6],[73,-83,6,0.6]]); put(V('grader'),62.5,-83,0);out.push('GRADER in the gap'); { const sb=driveShutBy; driveShutBy=async(...a)=>{const o=await sb(...a); out.push(T()+' shutBy '+(o&&o.name)+' may '+(o&&driveMayMove(o))); return o;}; }",D)
add('own2',bar.replace('const when','const when0')+wall+"wall([[62,-117,17,0.6],[45,-100,0.6,17],[79,-100,0.6,17],[52,-83,6.5,0.6],[73,-83,6,0.6]]); put(V('grader'),62.5,-83,0); out.push('ready '+state.vehicles.map(v=>v.kind+':'+readyToOperate(v)).join(' '));","null")
F="driveVehicle(V('pickup'),{x:235,z:-26},'Out to the farm lane')"
P="driveVehicle(V('pickup'),{x:150,z:-85},'Out to the plants')"
add('lane',bar+wall+"when(()=>state.riding&&state.botPos.x>110,()=>{put(V('grader'),180,-24,Math.PI/2);out.push(T()+' SHUT lane');});",F)
add('plant',wall+"when(()=>state.riding&&state.botPos.z<-15,async()=>{wall([[66,-46,24,0.6]]);out.push(T()+' SHUT pass');});",P)
add('own',bar.replace('const when','const when0')+wall+"wall([[62,-117,17,0.6],[45,-100,0.6,17],[79,-100,0.6,17],[51,-83,5.5,0.6],[74,-83,5,0.6]]); put(V('grader'),62.5,-81,0);out.push('GRADER in the gap');",D)
add('lane',bar.replace('const when','const when0')+wall+"when(()=>state.riding&&state.botPos.x>110,()=>{put(V('grader'),180,-24,Math.PI/2);out.push(T()+' SHUT lane');});",F)
add('lane2',wall+"when(()=>state.riding&&state.botPos.x>110,()=>{wall([[180,-23.5,0.6,60]]);out.push(T()+' SHUT lane');});",F.replace("235,z:-26","280,z:-110"))
add('own',bar.replace('const when','const when0')+wall+"wall([[62,-117,17,0.6],[45,-100,0.6,17],[79,-100,0.6,17],[51,-83,5.5,0.6],[74,-83,5,0.6]]); put(V('grader'),62.5,-81,Math.PI);out.push('GRADER in the gap');",D)
add('own',bar.replace('const when','const when0')+wall+"wall([[62,-117,17,0.6],[45,-100,0.6,17],[79,-100,0.6,17],[51,-83,5.5,0.6],[74,-83,5,0.6]]); put(V('grader'),62.5,-79.8,Math.PI);out.push('GRADER in the gap');",D)
add('lane30',wall+"when(()=>state.riding&&state.botPos.x>125,async()=>{wall([[180,-23.5,0.6,60]]);out.push(T()+' SHUT lane');await wait(30000);open();out.push(T()+' OPEN');});",F.replace("235,z:-26","280,z:-110"),'m9')
LL=lambda x,z:"driveVehicle(V('excavator'),{x:%s,z:%s},'The excavator out to the far site')"%(x,z)
ld="const ll=()=>state.vehicles.find(v=>v.kind==='lowloader'); const loaded=()=>state.riding===ll().id&&ll().load; readyToOperate=()=>true; put(V('excavator'),81,-164,0); setInterval(()=>{ if(!window.__l&&loaded()){window.__l=1;out.push(T()+' LOADED @'+state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0));}},500);"
add('ll0',wall+ld,LL(100,-22))
add('ll2',wall+ld+"when(()=>loaded()&&state.botPos.z>-125,async()=>{wall([[66,-46,24,0.6]]);out.push(T()+' SHUT pass');await wait(120000);open();out.push(T()+' OPEN');});",LL(100,-22),'m9')
add('boat0',wall,"takeTrip('rowboat','lake')")
LP="driveVehicle(V('paver'),{x:100,z:-22},'The paver out to the far site')"
ld=ld.replace("put(V('excavator'),81,-164,0); ","")
add('ll0',wall+ld,LP)
add('ll2',wall+ld+"when(()=>loaded()&&state.botPos.z>-125&&state.botPos.x>50,async()=>{wall([[66,-46,24,0.6]]);out.push(T()+' SHUT pass');await wait(120000);open();out.push(T()+' OPEN');});",LP,'m9')
LD=LP.replace("'paver'","'dozer'")
add('ld0',wall+ld,LD)
add('ld2',wall+ld+"when(()=>loaded()&&state.botPos.z>-125&&state.botPos.x>50,async()=>{ring(100,-22,60);out.push(T()+' SHUT all');await wait(120000);open();out.push(T()+' OPEN');});",LD,'m9')
SN="(async()=>{ const ts=tripStateNow(); ts.bogged=ts.bogged||{}; ts.bogged.snowmobile=true; __clock; ensureCalendar().startDayOfYear=20; const p=planTrip(V('snowmobile'),null); out.push('plan '+p.ok+' '+p.mode+' '+(p.why||'')+' drop '+JSON.stringify(p.drop)+' '+(p.dest&&p.dest.label)); state.isPracticing=false; return takeTrip(V('snowmobile'),null); })()"
add('sn0',wall,SN)
BT="(async()=>{ const p=planTrip(V('boat'),'lake'); out.push('plan '+p.ok+' '+p.mode+' '+(p.why||'')+' drop '+JSON.stringify(p.drop)); state.isPracticing=false; const r=takeTrip(V('boat'),'lake'); setInterval(()=>{ if(!window.__h&&tripStateNow().hitch){window.__h=1;out.push(T()+' HITCHED @'+state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0));}},300); return r; })()"
add('boat0',wall,BT)
LE=LP.replace("'paver'","'excavator'").replace("x:100,z:-22","x:-150,z:-100")
LF=LP.replace("'paver'","'excavator'").replace("x:100,z:-22","x:72,z:-60")
add('le0',wall+ld,LE)
add('lf0',wall+ld,LF)
add('le2',wall+ld+"when(()=>loaded(),async()=>{ring(-150,-100,30);out.push(T()+' SHUT all');await wait(120000);open();out.push(T()+' OPEN');});",LE,'m9')

SETUP=open('plane-setup.txt').read()
PL="(async()=>{ state.vehicles=state.vehicles.filter(o=>o.kind!=='pickup'); renderVehicles3D(); "+SETUP+" out.push('SET '+state.vehicles.map(o=>o.kind).join()); state.isPracticing=true; return planeRoad('north'); })()"
add('tr0',wall,PL)
add('tr2',wall+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(68,-136,45);out.push(T()+' SHUT');await wait(120000);open();out.push(T()+' OPEN');});",PL,'m9')
add('tr30',wall+"when(()=>state.riding&&state.botPos.z<-8,async()=>{wall([[64,-52,6,0.6]]);out.push(T()+' SHUT');await wait(30000);open();out.push(T()+' OPEN');});",PL,'m9')
PQ="V('grader').x=100;V('grader').z=-22;V('dozer').x=115;V('dozer').z=-22;V('truck').x=130;V('truck').z=-22;"
PL=PL.replace("(async()=>{ ","(async()=>{ "+PQ,1)
add('tr0',wall,PL); add('trb',wall,PL)
add('tr2',wall+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(68,-136,45);out.push(T()+' SHUT');await wait(120000);open();out.push(T()+' OPEN');});",PL)
add('tr30',wall+"when(()=>state.riding&&state.botPos.z<-8,async()=>{wall([[66,-52,24,0.6]]);out.push(T()+' SHUT');await wait(30000);open();out.push(T()+' OPEN');});",PL)
add('lane3',wall+"when(()=>state.riding&&state.botPos.x>125,()=>{wall([[180,-23.5,0.6,60]]);out.push(T()+' SHUT lane');});",F.replace("235,z:-26","280,z:-110"),'m9')

GAP=wall+"wall([[180,-58,0.6,28],[180,10,0.6,28]]); const G=V('grader'); "
FG=F.replace("235,z:-26","280,z:-110")
add('gap0',GAP,FG)
add('gap30',GAP+"when(()=>state.riding&&state.botPos.x>125,async()=>{put(G,180,-24,Math.PI/2);out.push(T()+' SHUT lane');await wait(30000);put(G,52,-161,0);out.push(T()+' OPEN');});",FG)
add('gap',GAP+"when(()=>state.riding&&state.botPos.x>125,async()=>{put(G,180,-24,Math.PI/2);out.push(T()+' SHUT lane');});",FG)

DBG='''{ const dw=driveWayLeft; let lt=0; driveWayLeft=(p,to)=>{const r=dw(p,to); if(__clock.now-lt>900&&state.botPos.x>120){lt=__clock.now; out.push(T()+' left '+Math.round(r)+' to '+to.x.toFixed(0)+','+to.z.toFixed(0)+' man '+!!manState.traj+' end '+JSON.stringify(currentPath[currentPath.length-1]));} return r;}; const dl=driveLongWay; driveLongWay=async(...a)=>{const r=await driveWayNow(a[0],a[1],true); out.push(T()+" LONG "+Math.round(a[2])+" "+Math.round(a[3])+" bare "+(r?Math.round(r.len)+" "+r.way.map(q=>q.x.toFixed(0)+","+q.z.toFixed(0)).join(" "):r)); return dl(...a);}; const dp=drivePassing; drivePassing=async(...a)=>{out.push(T()+' passing '+a[1].x.toFixed(0)+','+a[1].z.toFixed(0)); return dp(...a);}; }'''
add('gapd',GAP+DBG+"when(()=>state.riding&&state.botPos.x>125,async()=>{put(G,180,-24,Math.PI/2);out.push(T()+' SHUT lane');});",FG)

add('tr20',wall+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(68,-136,45);out.push(T()+' SHUT');await wait(1200000);open();out.push(T()+' OPEN');});",PL)
add('le20',wall+ld+"when(()=>loaded(),async()=>{ring(-121,-100,34);out.push(T()+' SHUT all');await wait(1200000);open();out.push(T()+' OPEN');});",LE)
add('trh',wall+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(68,-136,45);out.push(T()+' SHUT');await wait(100000);state.knownNeeds={...(state.knownNeeds||{}),water:true,food:true,sleep:true};state.fullness=10;out.push(T()+' HUNGRY');await wait(300000);open();out.push(T()+' OPEN');});",PL)
add('leh',wall+ld+"when(()=>loaded(),async()=>{ring(-121,-100,34);out.push(T()+' SHUT all');await wait(100000);state.knownNeeds={...(state.knownNeeds||{}),water:true,food:true,sleep:true};state.hydration=10;out.push(T()+' THIRSTY');await wait(300000);open();out.push(T()+' OPEN');});",LE)
add('pkh',wall+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(62,-100,17);out.push(T()+' SHUT');await wait(60000);state.knownNeeds={...(state.knownNeeds||{}),water:true,food:true,sleep:true};state.fullness=10;out.push(T()+' HUNGRY');await wait(200000);open();out.push(T()+' OPEN');});",D)

LX="(async()=>{ const L=ll(), e=V('excavator'); Object.assign(L,{load:e.id}); e.llHaul={onLowloader:L.id,to:{x:-121,z:-100,rotY:0}}; renderVehicles3D(); await wait(1500); out.push('SET '+JSON.stringify([L.x,L.z,L.rotY,e.x,e.z])); return driveVehicle(L,{x:-121,z:-100},'Hauling the excavator'); })()"
def lx(k,ms,mid=''):
    add(k,wall+ld+"when(()=>loaded(),async()=>{ring(-121,-100,34);out.push(T()+' SHUT all');"+mid+"await wait(%d);open();out.push(T()+' OPEN');});"%ms,LX)
lx('lx2',120000); lx('lx20',1200000); lx('lxh',300000,"await wait(100000);state.knownNeeds={...(state.knownNeeds||{}),water:true,food:true,sleep:true};state.hydration=10;out.push(T()+' THIRSTY');")
add('lx0',wall+ld,LX)
# where there is room beside the road: shut while he is still in town / on the farm lane
add('trs',wall+"when(()=>state.riding&&state.botPos.x>45,async()=>{ring(68,-136,45);out.push(T()+' SHUT');await wait(200000);open();out.push(T()+' OPEN');});",PL)
add('trf',wall+"when(()=>state.riding&&state.botPos.x>150,async()=>{ring(280,-60,50);out.push(T()+' SHUT');await wait(200000);open();out.push(T()+' OPEN');});",PL.replace("return planeRoad('north');","return rigTow(V('pickup')||state.vehicles.find(q=>q.id==='tow-live'),[{x:290,z:-22,h:Math.PI/2,run:3}],'Out to the farm',6);"))
add('trs',wall+"when(()=>state.riding&&state.botPos.x>45,async()=>{wall([[66,-30,24,0.6]]);out.push(T()+' SHUT');await wait(200000);open();out.push(T()+' OPEN');});",PL)
add('lw',wall+ld+"when(()=>loaded(),async()=>{ring(100,-22,24);out.push(T()+' SHUT all');await wait(260000);open();out.push(T()+' OPEN');});",LX.replace("x:-121,z:-100","x:100,z:-22"))
add('lw',wall+ld+"when(()=>loaded()&&state.botPos.x>5&&state.botPos.z>-130,async()=>{ring(100,-22,24);out.push(T()+' SHUT all');await wait(260000);open();out.push(T()+' OPEN');});",LX.replace("x:-121,z:-100","x:100,z:-22"))
# none: a place there is no way to at all, with nothing parked: said once, not asked every second
add('none',wall+"ring(62,-100,17); let asks=0; { const f=driveVehicleRun; driveVehicleRun=function(...a){asks++;return f.apply(this,a);}; }","(async()=>{ const r=[]; for(let i=0;i<20;i++){ const t0=__clock.now; const q=await driveVehicle(V('pickup'),{x:62,z:-100},'Out to the far site'); r.push(q+' '+((__clock.now-t0)/1000).toFixed(0)+'s '+asks); } return r.join(' | ')+' CARD '+state.moodTitle+' SAYS '+state.speechBubble; })()")
SV="const save=k=>{ savePersistentBrainStateNow(); const v=state.vehicles.find(q=>q.id===state.riding); out.push(T()+' SAVED '+state.vehicles.filter(q=>/tow-live|tr-live/.test(q.id)||/lowloader|excavator/.test(q.kind)||q===v||q.kind==='plane').map(q=>q.kind+' '+q.id+' '+q.x.toFixed(1)+','+q.z.toFixed(1)+','+(q.rotY||0).toFixed(2)+(q.load?' load '+q.load:'')).join(' | ')+' he '+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)); console.log('SNAP '+k+' '+JSON.stringify({...localStorage})); };"
add('sv',wall+SV+"when(()=>state.riding&&state.botPos.z<-20,async()=>{ring(68,-136,45);await wait(90000);save('store');open();});",PL)
add('svl',wall+SV+ld+"when(()=>loaded(),async()=>{ring(-121,-100,34);await wait(90000);save('store');open();});",LX)
own="const own=async f=>{ state.isPracticing=false; state.isBusy=false; for(let i=0;i<300&&!keloIsFree();i++){state.isPracticing=false; await wait(100);} return f(); };"
HX="(async()=>{ const v=V('excavator'), bay=homeBayFor(v); out.push('BAY '+JSON.stringify(bay).slice(0,90)); const r=await driveVehicle(v,{x:100,z:-22},'A drive'); out.push(T()+' THERE '+r+' '+v.x.toFixed(1)+','+v.z.toFixed(1)+','+v.rotY.toFixed(2)); const h=await own(()=>returnVehicleHome(v)); return r+' HOME '+h+' '+v.x.toFixed(1)+','+v.z.toFixed(1)+' off '+Math.hypot(v.x-bay.x,v.z-bay.z).toFixed(1); })()"
add('exh',wall+own+"{ const mn=maintNote; maintNote=function(w,e){ out.push(T()+' M:'+w+' '+JSON.stringify(e||{}).slice(0,160)); return mn.apply(this,arguments); }; }",HX)
add('exh',wall+own+"""{ const j1=articWayJob; articWayJob=function*(...a){ const q=yield* j1.apply(this,a); if(q.length&&Math.hypot(a[3].x-110.4,a[3].z+83.1)<1&&!window.__way) window.__way=q.dense; return q; }; const w0=articWholeWay; let n=0; articWholeWay=async function(v,A,to,rotY,whole,on){ const e=V('excavator'), f={x:state.botPos.x,z:state.botPos.z,h:state.botRotY}; if(v.kind==='lowloader'&&n++<2){ out.push(T()+' WHOLE from '+f.x.toFixed(1)+','+f.z.toFixed(1)+','+f.h.toFixed(2)+' to '+to.x.toFixed(1)+','+to.z.toFixed(1)+' rotY '+rotY+' on '+on+' ex '+e.x.toFixed(1)+','+e.z.toFixed(1)+','+e.rotY.toFixed(2)+' A '+JSON.stringify(A).slice(0,80)+' met '+JSON.stringify(drvState.articMet||null));
  const g={x:to.x,z:to.z,h:rotY+Math.PI/2,on}; for(const [l,r,a] of [['[goal]',articRoom(v,f,[g]),A],['LL_ARTIC',articRoom(v,f,[g]),LL_ARTIC]]){ const w=await articInSlices(articWayJob(v,a,f,g,[g],r,undefined,LL_WAY_LOOKS)); out.push(T()+' TRY '+l+' '+(w.length?w.dense.length+' hair '+w.hair:'none')); }
  { const r=articRoom(v,f,[g]), W=window.__way||[], B=articBody(v,f); let bx=B.bx,bz=B.bz; const bad=[]; W.forEach((q,i)=>{ const s=articOn(B,r,q.x,q.z,q.h,bx,bz,i>6); bx=s.bx; bz=s.bz; if(i>6&&!s.room) bad.push(i+':'+q.x.toFixed(0)+','+q.z.toFixed(0)); }); out.push('FIRST WAY '+W.length+' shut at '+bad.length+' '+bad.slice(0,14).join(' ')); if(bad.length){ const q=W[+bad[0].split(':')[0]]; const near=worldObstacles.filter(o=>obstacleProbe(o,q.x,q.z).d<8).map(o=>(o.parkedMachine||o.building||o.kind||'?')+'@'+o.x.toFixed(0)+','+o.z.toFixed(0)+' '+obstacleProbe(o,q.x,q.z).d.toFixed(1)); out.push('NEAR IT '+near.join(' | ').slice(0,400)); const e=V('excavator'); out.push('EX '+JSON.stringify(vsBoxes(e.id,vehicleMeshes[e.id]).out.map(b=>[b.x0,b.x1,b.z0,b.z1,b.y0].map(z=>z&&+z.toFixed(1)))).slice(0,380)); } { const px=110.4,pz=-87.1; out.push('OBST '+worldObstacles.map(o=>[obstacleProbe(o,px,pz).d,o]).filter(q=>q[0]<4).map(q=>q[0].toFixed(2)+' '+JSON.stringify(q[1]).slice(0,170)).join(' | ')); out.push('SPOT drawn '+llDrawnNear(v,px,pz,2.35,true,llHighEmpty(v))+' ground '+drvBadGround(px,pz)+' grade '+(drvCell(px,pz)<0&&drvOffGridGrade(px,pz))+' veh '+drvOtherVehicles(drvSize(v,vehicleMeshes[v.id])).filter(b=>drvInBox(b,px,pz,2.35)).map(b=>b.v&&b.v.name).join()+' he '+state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0)); const bx3=new THREE.Box3(), L=[]; scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; const nm=[];let p=o,h=true;while(p){if(p.visible===false)h=false;nm.push(p.name||p.type);p=p.parent;} bx3.setFromObject(o); const w=bx3.max.x-bx3.min.x; if(w<40&&bx3.min.x<px+2.6&&bx3.max.x>px-2.6&&bx3.min.z<pz+2.6&&bx3.max.z>pz-2.6) L.push((h?'':'HID ')+nm.slice(0,4).join('<')+' ['+[bx3.min.x,bx3.max.x,bx3.min.z,bx3.max.z,bx3.min.y,bx3.max.y].map(q=>q.toFixed(1)).join(' ')+'] g '+getAnalyticalGroundHeight(px,pz).toFixed(1)); }); out.push('THERE '+L.slice(0,9).join(' ## ')); } const s=[]; for(let d=-40;d<=44;d+=4) s.push(r(g.x+Math.sin(g.h)*d,g.z+Math.cos(g.h)*d)); out.push('ROOM along the pose from -40 to 44: '+s.join('')); } }
  const r=await w0.call(this,v,A,to,rotY,whole,on); if(n<3) out.push(T()+' WHOLE gives '+(r?r.length:r)); if(n>=1&&!r) { window.__stop=1; } return r; }; }""",HX)

add("exh",wall+own+"{ const mn=maintNote; maintNote=function(w,e){ if(/load-place|start|tow-failed|not-there|loaded|offline/.test(w)) out.push(T()+' M:'+w+' '+JSON.stringify(e||{}).slice(0,160)); return mn.apply(this,arguments); }; }",HX)
add('dt',wall+own+"{ const mn=maintNote; maintNote=function(w,e){ out.push(T()+' M:'+w+' '+JSON.stringify(e||{}).slice(0,160)); return mn.apply(this,arguments); }; const f=driveVehicle; driveVehicle=async function(v,t,l,o){ out.push(T()+' DRIVE '+v.name+' '+v.x.toFixed(0)+','+v.z.toFixed(0)+' to '+t.x.toFixed(1)+','+t.z.toFixed(1)+' '+l+' '+JSON.stringify(o||{})); const r=await f.apply(this,arguments); out.push(T()+' DROVE '+r+' '+v.x.toFixed(1)+','+v.z.toFixed(1)+' riding '+state.riding); return r; }; const w=keloCantReach; keloCantReach=function(v){ out.push(T()+' CANTREACH '+v.name); return w.apply(this,arguments); }; }","own(()=>takeTrip('dump truck',null))")
add('pv',wall+own+"{ const mn=maintNote; maintNote=function(w,e){ if(!/artic-(route|way|lead)/.test(w)) out.push(T()+' M:'+w+' '+JSON.stringify(e||{}).slice(0,140)); return mn.apply(this,arguments); }; }",LP)
