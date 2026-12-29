(async()=>{ const out=[]; state.isPracticing=true; scheduleReturnHome=()=>{};
 const L=(state.vehicles||[]).filter(v=>/^(land)$/.test((vehicleTypeFor(v.name)||{}).mode));
 out.push(L.map(v=>v.kind+' '+v.x.toFixed(1)+','+v.z.toFixed(1)+' len '+(vehicleMeshes[v.id]?drvSize(v,vehicleMeshes[v.id]).len.toFixed(1):'?')).join(' | '));
 // every place the overflow may give, whatever else stands there
 const A=YARD_SLOTS[YARD_SLOTS.length-1], C=[], roadless=[];
 const type=vehicleTypeFor(L.find(v=>v.kind==='bike'||/mountain/i.test(v.name)).name);
 const old=state.vehicles, park=[]; const real=overflowParkingSlot;
 // ask the real function again and again, each answer taken by a stand-in
 for(let i=0;i<60;i++){ const s=real(YARD_SLOTS,type,park.concat(YARD_SLOTS.map(q=>({x:q[0],z:q[1],rotY:0,name:'x',kind:'pickup'})))); if(C.some(q=>q[0]===s[0]&&q[1]===s[1]))break; C.push(s); park.push({x:s[0],z:s[1],rotY:s[2]||0,name:L[0].name,kind:'pickup'}); }
 out.push('places '+C.length+': '+C.map(q=>q[0]+','+q[1]).join(' '));
 const P={lay:[70.7,-25.5],west:[-64,-100],pass:[66,-55],shore:[45,8],wr:[-38,-25],bypass:[17,-18],ws:[100,-22],hall:[86,-95]};
 const big=L.filter(v=>['mixer','lowloader','truck','grader','excavator','paver','dozer','towtruck','wrecker','graintruck'].includes(v.kind)||/tow truck|grain truck/i.test(v.name));
 const len=w=>w===undefined?-1:w?Math.round(w.reduce((s,q,i)=>s+(i?Math.hypot(q.x-w[i-1].x,q.z-w[i-1].z):0),0)):0;
 const bike=L.find(v=>/mountain/i.test(v.name)), b0={x:bike.x,z:bike.z,r:bike.rotY};
 const put=(x,z)=>{bike.x=x;bike.z=z;bike.rotY=0;const m=vehicleMeshes[bike.id];if(m){m.position.x=x;m.position.z=z;m.rotation.y=0;m.updateMatrixWorld(true);}};
 const ask=async(v,a,b)=>drvPlanFor({...v,x:P[a][0],z:P[a][1],rotY:0},{x:P[b][0],z:P[b][1]},{grid:true});
 await driveKeepSleep(90000); put(-300,-300); await driveKeepSleep(1500); const pairs=[['lay','wr'],['pass','wr'],['wr','pass'],['ws','west'],['west','ws'],['shore','pass'],['hall','wr'],['wr','hall'],['ws','shore'],['bypass','pass'],['pass','bypass']], base={}; const t0=performance.now();
 for(const v of big) for(const [a,b] of pairs){ const w=await ask(v,a,b); base[v.id+a+b]=len(w); if(v.kind==='mixer')out.push('mixer '+a+'>'+b+' '+len(w)+' '+(w||[]).slice(0,14).map(q=>q.x.toFixed(0)+','+q.z.toFixed(0)).join(' ')); }
 out.push(big.map(v=>v.kind+':'+pairs.map(([a,b])=>base[v.id+a+b]).join('/')).join(' | ')+' in '+Math.round(performance.now()-t0)+' ms');
 for(const s of C){ put(s[0],s[1]); await driveKeepSleep(1500); const bad=[]; for(const v of big) for(const [a,b] of pairs){ const l=len(await ask(v,a,b)),q=base[v.id+a+b]; if(q>0&&(l<=0||l>q+30))bad.push(v.kind+' '+a+'>'+b+' '+l+'/'+q); } if(bad.length)out.push('AT '+s.slice(0,2)+' '+bad.length+': '+bad.slice(0,30).join('; ')); if(performance.now()-t0>4e5){out.push('time');break;} }
 put(b0.x,b0.z); out.push('ms '+Math.round(performance.now()-t0)); return out.join('\n'); })()
