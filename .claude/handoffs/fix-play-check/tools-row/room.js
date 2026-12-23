(async()=>{ const go=p=>{let d=null;p.then(v=>d=[v],e=>d=['ERR '+e.stack]);return (async()=>{const C=window.__clock;for(let i=0;i<40000&&!d;i++)await C.go(1000/30);return d?d[0]:'never';})();};
const F=farmState(),out=[],BACK=DM*1.6,base=farmImplParkSpot; farmImplParkSpot=k=>{const p=base(k);return FARM_IMPLEMENTS[k]&&FARM_IMPLEMENTS[k].stage2&&k!=='rollermill'?{...p,z:p.z+BACK}:p;};
await go(wait(3000)); for(let i=0;i<60;i++){ if(await go(free(10))) break; }
const v=farmMachineOf('compact'); state.isPracticing=true; Object.assign(v,{x:423,z:-111,rotY:-Math.PI}); renderVehicles3D(); const b=boardingSpot(v); state.botPos={...b};state.targetPos={...b};keloGroup.position.x=b.x;keloGroup.position.z=b.z; await go(wait(1500)); await go(farmBoard(v));
farmRenderImplements(); await go(wait(1500)); if(farmImplMeshes.planter)out.push('planter drawn at '+farmImplMeshes.planter.position.x.toFixed(1)+','+farmImplMeshes.planter.position.z.toFixed(1));
const keep=state.botPos,kr=state.botRotY;
for(const KEY of ['tiller','planter','cultivator','digger','airblast','mower']){ F.hitch={vid:v.id,impl:KEY}; farmRenderImplements(); await go(wait(700));
 const p=farmCouplingPoint(KEY,v),h=farmImplFacing(KEY); let tot=0,ok=0,which='';
 const me0=drvRiding(); const stand=farmPathClear(me0,[{x:p.x,z:p.z,h},{x:p.x,z:p.z,h}]);
 for(const dz of [-3.5,-6,-9]) for(const dx of [-24,-16,-10,-5,5,10,16,24,32]) for(const [n,a] of [['W',-Math.PI/2],['E',Math.PI/2]]){ const q={x:p.x+dx,z:p.z+dz}; state.botPos=q; state.botRotY=a; const me=drvRiding(); if(!farmPathClear(me,[{...q,h:a},{...q,h:a}]))continue; tot++; if(farmRoundPath(me,p,h,'back')){ok++;which+=' '+dx+'/'+dz+n;} }
 state.botPos=keep;state.botRotY=kr; out.push(KEY+' goal '+p.x.toFixed(0)+','+p.z.toFixed(1)+' stands clear '+stand+': '+ok+' of '+tot+which.slice(0,120)); F.hitch=null; }
return out.join('\n'); })()
