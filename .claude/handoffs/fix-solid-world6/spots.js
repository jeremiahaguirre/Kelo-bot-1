const nm=o=>{const a=[];while(o&&o!==scene&&a.length<4){a.push(o.name||(o.userData&&(o.userData.itemName||o.userData.key))||o.type);o=o.parent}return a.join('<')};const g=v=>+v.toFixed(2);
window.__tight=[];{const f=choreGo;choreGo=async(x,z,tol=0.3,ms)=>{const r=await f(x,z,tol,ms),d=Math.hypot(state.botPos.x-x,state.botPos.z-z);if(!r||d>tol*0.75){const y=keloFloorAt(x,z),l=solidAround(x,z,y,1.2),q=solidRoom(l,x,z,y,.9);say('GO',r?'ok':'FAIL','to',g(x),g(z),'tol',tol,'left',g(d),'room there',g(q.d),'of',SOLID.R,q.hit&&q.hit.o?nm(q.hit.o):q.r?nm(q.r.o):Object.keys(q).join(),'within',solidWithin(l,x,z,y))}return r}}

const day=n=>{const c=ensureCalendar();c.startDayOfYear=(c.startDayOfYear+n-worldNow().dayOfYear+DAYS_PER_YEAR)%DAYS_PER_YEAR;c.epoch-=((11-worldNow().hour+24)%24)/24*WORLD_DAY_MS;return wait(1500)};

// hands: how near each comes to where it reaches, a moment after it began, standing
{const H={};let fn=null,t0=0,best=null,mood='';const q=new THREE.Vector3();window.__hands=H;const end=()=>{if(best&&best.n>8){const k=best.mood;H[k]=H[k]||[];H[k].push(+(best.d/1.6*100).toFixed(0))}best=null};
window.__after=()=>{if(keloReach.fn!==fn){end();fn=keloReach.fn;t0=performance.now()}if(!fn||state.isWalking||performance.now()-t0<500)return;const T=keloReachTargets();if(!T)return;let d=0;const one=(p,h)=>{h.getWorldPosition(q);return Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)};if(T.both)d=Math.min(one(T.both,keloLeftHand),one(T.both,keloRightHand));else for(const [p,hs] of [[T.l,keloLeftHand],[T.r,keloRightHand]])if(p)d=Math.max(d,Math.min(one(p,hs),one(p,hs===keloLeftHand?keloRightHand:keloLeftHand)));if(!best)best={d:9,n:0,mood:state.moodTitle};best.n++;best.d=Math.min(best.d,d)}}
const M=[];setInterval(()=>{const m=state.moodTitle;if(M[M.length-1]!==m)M.push(m)},200);
const play=async(n,f)=>{let r;try{r=await own(f)}catch(e){r='ERR '+(e&&e.stack)}say('END',n,JSON.stringify(r)===undefined?'undefined':JSON.stringify(r).slice(0,200),'|',M.splice(0).join(' > ').slice(0,300));say('hands cm',window.__hands);for(const k in window.__hands)delete window.__hands[k]};

await wait(5000);const p=chorePostPose('blower');for(const dx of [0,.6,1.2,1.8])say('blower place',p.x+dx,g(solidRoom(solidAround(p.x+dx,p.z,keloFloorAt(p.x+dx,p.z),1.4),p.x+dx,p.z,keloFloorAt(p.x+dx,p.z),.9).d));
// every spot in the game's lists he is sent to stand at: is it one he may stand on, and if not how far off is the nearest?
const L=[],add=(n,x,z,ry=null)=>{if(Number.isFinite(x)&&Number.isFinite(z))L.push([n,x,z,ry])};
const H=p=>[HOUSE.x+p.x,HOUSE.z+p.z];
try{add('book shelf',...H(READ_SHELF.stand),Math.PI);add('couch',...H(READ_COUCH.stand),0);READ_ROUND.forEach((p,i)=>add('round '+i,...H(p)))}catch(e){say(e.message)}
add('work bench',WORK_BENCH.x,WORK_BENCH.z);add('charger',CHORE_CHARGER.x-.62,CHORE_CHARGER.z,Math.PI/2);add('roof kit post',SOLAR_POST.x+.7,SOLAR_POST.z,-Math.PI/2);
for(const k in TOWN_LOCATIONS){const t=TOWN_LOCATIONS[k];add('town '+k,t.x,t.z)}
for(const p of ['batch','asphalt','crusher','aggregate','concrete'])for(const s of ['control','bay','tank','panel']){try{const q=plantSpot(p,s);if(q)add('plant '+p+' '+s,q.x,q.z)}catch(e){}}
for(const k of ['mower','blower']){const M=choreBayPose(k);for(const q of [1.5,CHORE_HOLD])add('bay '+k+' '+g(q),choreHoldSpot(M,q).x,choreHoldSpot(M,q).z)}
for(const t of L){const [n,x,z,ry]=t;state.botPos={x:x+2.5,z};state.targetPos={...state.botPos};await wait(700);const y=keloFloorAt(x,z),l=solidAround(x,z,y,1.4),R=solidRoom(l,x,z,y,.9),w=solidWithin(l,x,z,y);if(R.d>=SOLID.R&&!w)continue;const q=solidStandSpot(x,z,ry);say(n,g(x),g(z),'room',g(R.d),w?'WITHIN':'',R.r?nm(R.r.o):'','nearest',q?g(Math.hypot(q.x-x,q.z-z)):'over 0.6')}say('looked at',L.length);
