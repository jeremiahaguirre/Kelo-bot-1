(async()=>{ const go=p=>{let d=null;p.then(v=>d=[v],e=>d=['ERR '+e.stack]);return (async()=>{const C=window.__clock;for(let i=0;i<60000&&!d;i++)await C.go(1000/30);return d?d[0]:'never';})();};
const F=farmState(),out=[];
await go(wait(3000)); for(let i=0;i<60;i++){ if(await go(free(10))) break; }
for(const [KEY,MK,x,z,rot] of STARTS){
 const v=farmMachineOf(MK); state.isPracticing=true; if(state.riding)await go(farmUnboard(v)); 
 Object.assign(v,{x,z,rotY:rot-Math.PI/2}); renderVehicles3D(); const b=boardingSpot(v); state.botPos={...b};state.targetPos={...b};keloGroup.position.x=b.x;keloGroup.position.z=b.z; await go(wait(1200));
 const bd=await go(farmBoard(v)); F.hitch={vid:v.id,impl:KEY}; farmRenderImplements(); await go(wait(1200));
 const t0=__clock.now,tr=[];const M=()=>farmImplMeshes[KEY];let big=0,turn=0,l=null,at='';const jv=setInterval(()=>{const m=M();if(!m)return;const q=[m.position.x,m.position.z,m.rotation.y];if(l){const d=Math.hypot(q[0]-l[0],q[1]-l[1]),a=Math.abs(Math.atan2(Math.sin(q[2]-l[2]),Math.cos(q[2]-l[2])));if(d>big||a>turn){big=Math.max(big,d);turn=Math.max(turn,a);at=((__clock.now-t0)/1000).toFixed(0);}}l=q;},33); const iv=setInterval(()=>tr.push(state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0)),8000);
 const r=await go(Promise.race([farmUnhitch(),wait(400000).then(()=>'time up')])); clearInterval(iv);await go(wait(3000));clearInterval(jv);const pk=r===undefined?await go(Promise.race([farmPark(v),wait(200000).then(()=>'time up')])):'-';
 out.push(KEY+' from '+x+','+z+' board '+bd+': '+(r===undefined?'BACK':JSON.stringify(r))+' '+((__clock.now-t0)/1000).toFixed(0)+' s at '+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' heading '+state.botRotY.toFixed(2)+' PARKED '+JSON.stringify(pk)+' IMPLEMENT JUMP '+big.toFixed(2)+' u '+(turn*57.3).toFixed(0)+' deg at '+at+(r===undefined?'':' '+tr.slice(-16).join(' ')));
 F.hitch=null; farmImplState.coupling=null; farmRenderImplements(); if(state.riding){v.x=x;v.z=z;} }
return out.join('\n'); })()
