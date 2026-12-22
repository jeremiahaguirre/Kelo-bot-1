readyToOperate=()=>true;ensureAggregatePlantState();await settled();const v=await REG('A concrete mixer truck');await sleep(2000);const bay=plantSpot('batch','bay');
const tr=drvNote;drvNote=function(k,x){log('note',k,R(state.botPos.x),R(state.botPos.z),R(state.botRotY-Math.PI/2),JSON.stringify(x||'').slice(0,100));return tr.apply(this,arguments);};
for(const [mode,x,z,r] of [['lineUp',146,-36,Math.PI/2],['lineUp',150,-57.45,0]]){v.x=x;v.z=z;v.rotY=r;renderVehicles3D();await sleep(500);const b=boardingSpot(v);state.botPos={...b};state.targetPos={...b};await sleep(300);
const t0=T();const o={rotY:0,lineUp:24};const ok=await driveVehicle(v,{x:bay.x,z:bay.z},'x',o);log(mode,String(ok),'off',R(v.x-bay.x),R(v.z-bay.z),'turn',R(v.rotY,3),R(T()-t0)+' s');}
