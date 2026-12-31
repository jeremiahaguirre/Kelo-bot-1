const N=(...a)=>window.__notes.push(a.join(' ')); try {
const ex=state.vehicles.find(v=>v.kind==='excavator'), ll=state.vehicles.find(v=>v.kind==='lowloader');
const set=(v,x,z,h)=>{ v.x=x; v.z=z; v.rotY=h; const m=vehicleMeshes[v.id]; m.position.set(x,getAnalyticalGroundHeight(x,z),z); m.rotation.y=h; };
N('KNOWN',LL_DROP.KNOWN.concat(LL_DROP.YARD.at).map(p=>p[0]+','+p[1]+':'+llUnloadRoom(ll,ex,{x:p[0],z:p[1]})).join(' '));
set(ll,-39,-140.2,-Math.PI/4); set(ex,-39,-140.2,-Math.PI/4); ll.load=ex.id; ex.llHaul={onLowloader:ll.id,tied:true}; renderVehicles3D(); await wait(1500);
state.isBusy=true; const r=await lowloaderTransport(ex,{x:-225.45,z:-225.45},'load the shot rock'); state.isBusy=false;
N('CARRIED',r,'EX',[ex.x.toFixed(1),ex.z.toFixed(1)],'LL',[ll.x.toFixed(1),ll.z.toFixed(1)]); if(r){ const q=await driveVehicle(ex,{x:-225.45,z:-225.45},'on to the rock',{ownPower:true}); N('ON',q,[ex.x.toFixed(1),ex.z.toFixed(1)]); await llRigHome(ll); N('HOME',[ll.x.toFixed(1),ll.z.toFixed(1)]); }
} catch(e){ N('ERR',e&&e.stack); } window.__over=true; return 'done';
