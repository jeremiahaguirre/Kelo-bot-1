try{ const N=(...a)=>window.__notes.push(a.join(' ')), free=async()=>{for(let i=0;i<600&&!keloIsFree();i++)await wait(200);}, T=()=>((window.__clock.now-window.__from)/1000).toFixed(0);
let c=''; setInterval(()=>{ const s=state.moodTitle+' | '+(state.speechBubble||'').slice(0,90); if(s!==c){c=s;N('CARD',s);} },300);
const set=(v,x,z,h)=>{ Object.assign(v,{x,z,rotY:h}); const m=vehicleMeshes[v.id]; m.position.set(x,getAnalyticalGroundHeight(x,z),z); m.rotation.set(0,h,0); renderVehicles3D(); };
const truck=state.vehicles.find(v=>/dump truck/i.test(v.name)), pick=state.vehicles.find(v=>/pickup/i.test(v.name)), was={x:truck.x,z:truck.z,rotY:truck.rotY};
// on foot: along Workshop Road's east lane, the truck set across his way as he walks
put(62,-70); await free(); state.moodTitle='Walking down Pass Road'; state.isBusy=true; const w=keloGoTo({x:62,z:-20},120000,2); await wait(2500); set(truck,62,-44,0); N('SHUT foot',T()); N('FOOT',await w,T(),state.botPos.x.toFixed(1),state.botPos.z.toFixed(1)); state.isBusy=false; await wait(1500);
// at the wheel: the pickup home from the north by Pass Road, the truck across it again further on
set(truck,was.x,was.z,was.rotY); await wait(800); set(pick,66,-100,-Math.PI/2); put(70,-98); await free(); const d=driveVehicle(pick,{x:60,z:-5},'Driving the pickup down Pass Road'); for(let i=0;i<200&&state.riding!==pick.id;i++)await wait(200); await wait(2500); set(truck,62,-44,0); N('SHUT wheel',T(),'he at',state.botPos.z.toFixed(0)); N('WHEEL',await d,T(),pick.x.toFixed(1),pick.z.toFixed(1)); await wait(1500); set(truck,was.x,was.z,was.rotY);
}catch(e){window.__notes.push('ERR '+e.stack);} window.__over=true; return 1;
