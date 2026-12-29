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
wall="const W=[],WM=[]; let wOn=true; const wallTag='@TAG@'; const wall=(a)=>{ for(const [x,z,hw,hd] of a){ const o=obstacleBox(x,z,hw,hd,wallTag?{parkedMachine:wallTag}:{building:'bar'}); W.push(o); const m=new THREE.Mesh(new THREE.BoxGeometry(hw*2,2.2,hd*2),new THREE.MeshStandardMaterial({color:0xcc4422})); m.position.set(x,getAnalyticalGroundHeight(x,z)+1,z); m.name='bar'; if(wallTag)m.userData.vsVehicle=true; scene.add(m); WM.push(m);} }; setInterval(()=>{ if(wOn){ const miss=W.filter(o=>!worldObstacles.includes(o)); if(miss.length) worldObstacles=worldObstacles.concat(miss);} },100); const open=()=>{ wOn=false; worldObstacles=worldObstacles.filter(o=>!W.includes(o)); WM.forEach(m=>scene.remove(m)); }; const ring=(x,z,r)=>wall([[x-r,z,0.6,r],[x+r,z,0.6,r],[x,z-r,r,0.6],[x,z+r,r,0.6]]); const when=async(f,g)=>{while(!f())await wait(200);g();};"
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
