#!/bin/bash
# boat.sh port "A canoe" short : start a push-off with pictures (after boatprep); then boatres.sh
S=${S:-/tmp/kelo}   # a folder with run.sh, save.sh, p/
$S/run.sh $1 "window.__pics={};window.__done=0;window.__r='x';(async()=>{while(!keloIsFree()||tripBusy())await new Promise(r=>setTimeout(r,200));state.targetPos={...state.botPos};await goBoat('$2');const v=__v;const shot=n=>{const b=keloGroup.position;pic('$3'+n,[b.x+2.6,b.y+2.4,b.z+0.4+(n>5?1:0)],[b.x+0.2,b.y+0.8,b.z-0.6],50)};
const C=[()=>boatPush&&boatPush.k===0&&Math.max(keloIK.reachWL,keloIK.reachWR)>0.95,()=>boatPush&&boatPush.k>0.45,()=>boatPush&&boatPush.k>0.98,()=>boatPush&&boatPush.gone>0.15,()=>boatPush&&boatPush.gone>=0.36,()=>boatPush&&boatPush.up>0.12,()=>!boatPush&&!boatShipped&&state.riding,()=>{const r=vehicleRideStates.get(vehicleMeshes[v.id]);return r.oarAmp>0.5}];
for(let i=0;i<C.length;i++){await freeze(C[i]);if(__r)break;shot(i)}window.__done=1})()" 20 >/dev/null
