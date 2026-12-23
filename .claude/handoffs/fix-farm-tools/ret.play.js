(async()=>{ const go=p=>{let d=null;p.then(v=>d=[v],e=>d=['ERR '+e.stack]);return (async()=>{const C=window.__clock;for(let i=0;i<60000&&!d;i++)await C.go(1000/30);return d?d[0]:'never';})();};
const F=farmState(),out=[];
await go(wait(3000)); for(let i=0;i<60;i++){ if(await go(free(10))) break; }
for(const [KEY,MK,x,z,rot] of STARTS){
 const v=farmMachineOf(MK); state.isPracticing=true; if(state.riding)await go(farmUnboard(v));
 Object.assign(v,{x,z,rotY:rot-Math.PI/2,fuel:95}); renderVehicles3D(); const b=boardingSpot(v); state.botPos={...b};state.targetPos={...b};keloGroup.position.x=b.x;keloGroup.position.z=b.z; await go(wait(1200));
 const bd=await go(farmBoard(v)); F.hitch={vid:v.id,impl:KEY}; farmRenderImplements(); await go(wait(1200));
 const t0=__clock.now,tr=[];let l=null,jump='';const jv=setInterval(()=>{const m=farmImplMeshes[KEY];if(!m)return;const q=[m.position.x,m.position.z,m.rotation.y];if(l){const d=Math.hypot(q[0]-l[0],q[1]-l[1]),a=Math.abs(Math.atan2(Math.sin(q[2]-l[2]),Math.cos(q[2]-l[2])))*57.3;if(d>1||a>12)jump+=' '+((__clock.now-t0)/1000).toFixed(0)+'s '+d.toFixed(1)+'u '+a.toFixed(0)+'deg';}l=q;},33);
 let ln='';const iv=setInterval(()=>{const n=drvLog.slice(-1)[0],s=n?JSON.stringify(n).slice(0,130):'';tr.push(((__clock.now-t0)/1000).toFixed(0)+' '+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' h'+state.botRotY.toFixed(2)+' '+(farmImplState.coupling?(farmImplState.coupling.left?'left':'cpl'):'')+(s!==ln?' '+s:''));ln=s;},2500);
 const r=await go(Promise.race([farmUnhitch(),wait(300000).then(()=>'time up')])),t1=((__clock.now-t0)/1000).toFixed(0);tr.push('-- unhitched '+JSON.stringify(r)); const pk=r===undefined?await go(Promise.race([farmPark(v),wait(150000).then(()=>'time up')])):'-'; clearInterval(iv);clearInterval(jv);
 out.push(KEY+' from '+x+','+z+' board '+bd+': unhitch '+(r===undefined?'BACK':JSON.stringify(r))+' '+t1+' s, PARKED '+JSON.stringify(pk)+' '+((__clock.now-t0)/1000).toFixed(0)+' s at '+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)+' JUMPS'+jump+(TR?'\n'+tr.join('\n'):''));
 F.hitch=null; farmImplState.coupling=null; farmRenderImplements(); }
return out.join('\n'); })()
