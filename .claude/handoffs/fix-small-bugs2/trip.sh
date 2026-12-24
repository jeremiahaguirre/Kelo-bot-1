# trip.sh port "vehicle name" x z day
P=$1; for i in $(seq 1 20); do f=$(curl -s -m 30 localhost:$P/run --data-binary "await new Promise(r=>setTimeout(r,2500));return keloIsFree()&&!tripBusy()&&!state.isBrowsing"); [ "$f" = true ] && break; done; echo free $f; curl -s -m 60 localhost:$P/run --data-binary "window.__nodraw=true; day($5,12);
for(const n of ['A set of tire chains']) if('$2'.includes('pickup')&&!state.toolInventory.includes(n))state.toolInventory.push(n);
let v=(state.vehicles||[]).find(o=>o.name==='$2'); if(!v){registerVehicle('$2');v=state.vehicles.find(o=>o.name==='$2');} if($3){v.x=$3;v.z=$4;}
v.fuel=100;v.charge=100;v.condition=100; readyToOperate=()=>true; const r=knowHowRule(v.name); if(r)state.knowHow[r.key]=true; renderVehicles3D();
state.botPos={x:v.x+3,z:v.z+3};state.targetPos={...state.botPos};keloSimSnap();
window.__L=[];window.__r=null;window.__home=[v.x,v.z];window.__v=v;let last='',t0=driveGameMs(),w0=Date.now();window.__maxd=0;
clearInterval(window.__iv);window.__inside=0;__iv=setInterval(()=>{const p=state.botPos;if(workshopBuildingAt(p.x,p.z,0))__inside++;if(state.moodTitle!==last){last=state.moodTitle;__L.push([Math.round((driveGameMs()-t0)/1000),last,p.x.toFixed(0),p.z.toFixed(0),state.riding?'R':'']);}},200);
takeTrip(v,'mountain','','Test').then(r=>{__r=[r,Math.round((driveGameMs()-t0)/1000),Math.round((Date.now()-w0)/1000)]},e=>{__r=['ERR '+e]});return [v.name,v.x,v.z,worldNow().season]"
for i in $(seq 1 60); do sleep 8; o=$(curl -s -m 30 localhost:$P/run --data-binary "return __r"); [ "$o" != null ] && [ -n "$o" ] && break; done
curl -s -m 30 localhost:$P/run --data-binary "return [__r,'indoors '+__inside,'home off '+Math.hypot(__v.x-__home[0],__v.z-__home[1]).toFixed(1),state.speechBubble,(state.diaryEntries[0]||{}).text,__L]"
