// BUG-160: his hips and feet against the floor on every floor of both Workshop buildings, each frame of real walks. Run with
// fix-ws-plasma-probes/look.cjs; MODE=ws, north or scan (scan: what a foot probe finds over a grid of each floor, no walking).
state.isBusy = true; for (let i=0;i<150&&(indoorTrip.active||state.isWalking);i++) await wait(100);
const cm=v=>Math.round(v/1.6*1000)/10, North=MODE.startsWith('north'), out={};
const nm=o=>{ const a=[]; for(;o&&o!==scene&&a.length<4;o=o.parent) a.push(o.name||(o.userData&&o.userData.key)||o.type); return a.join('<'); };
if (MODE==='scan') {
  if (!wnBuilt.north) buildNorthBuilding3D(); await wait(3000); scene.updateMatrixWorld(true);
  for (const [b,site,ys] of [['ws',workshopSite(),[1,2,3].map(wsFloorY)],['north',northBuildingSite(),NORTH_BUILDING.floors]]) for (let f=1;f<=ys.length;f++) {
    if (b==='north') wnSetDecksFor(f); Object.assign(indoorTrip,{site}); indoorTrip.active=true;
    const obs = b==='ws'?wsObstacles(f):null, y=siteToWorld(site,0,0,ys[f-1]).y, half=b==='ws'?WS_IN:{x:(site.w||NORTH_BUILDING.w)/2-0.4,z:(site.d||NORTH_BUILDING.d)/2-0.4};
    const h={}; let n=0; for(let x=-half.x;x<=half.x;x+=0.35) for(let z=-half.z;z<=half.z;z+=0.35) { if(obs&&obs.some(o=>x>o.minX&&x<o.maxX&&z>o.minZ&&z<o.maxZ)) continue; const p=siteToWorld(site,x,z,ys[f-1]); keloIK.under=null; const g=keloIkGroundAt(p.x,p.z,y)-y; n++; if(Math.abs(g)>0.032){ const k=cm(g)+' '+(keloIK.under?nm(keloIK.under):'-'); (h[k]=h[k]||[0,r2(x),r2(z)])[0]++; } }
    indoorTrip.active=false; out[b+f]={n,off:Object.entries(h).sort((a,b)=>b[1][0]-a[1][0]).slice(0,9)}; }
  return out;
}
let label='', prev=null; const R={}; const base=keloApplyIK;
keloApplyIK=function(t,dt,ctx){ const root=keloGroup.position.y; base(t,dt,ctx); if(!indoorTrip.active||!label) return;
  const K=keloIK, fl=indoorTrip.pos.y, walk=state.isWalking&&!indoorTrip.ride; const r=R[label]||(R[label]={n:0,over2:0,hip:0,lo:9,hi:-9,dt:0}); if(!walk) return; 
  // (stairs and ramps: his height changes)
  const flat=prev&&Math.abs(prev-fl)<1e-4; prev=fl; if(!flat) return; r.n++; r.dt=Math.max(r.dt,dt);
  for(const s of ['L','R']){ const F=K[s]; if(!F.planted) continue; const d=F.ly-fl; if(d<r.lo) r.lo=d; if(d>r.hi) r.hi=d; if(Math.abs(d)>0.032){ r.over2++; const k=cm(d)+' '+nm(K.under); r.on=r.on||{}; r.on[k]=(r.on[k]||0)+1; } }
  const D=fl-keloGroup.position.y; if(D>r.hip){ r.hip=D; const g=wsOrNorth(); r.at={x:r2(keloGroup.position.x-g.x),z:r2(keloGroup.position.z-g.z),mode:keloAnim.mode,lift:cm(root-fl),drop:cm(K.drop),sp:r2(keloAnim.speed||0),dt:r2(dt),L:foot('L'),R:foot('R'),tasks:label}; }
  r.h=r.h||{}; const b=D<0.032?'<2':D<0.08?'<5':D<0.16?'<10':D<0.24?'<15':'15+'; r.h[b]=(r.h[b]||0)+1; };
const wsOrNorth=()=>indoorTrip.site.group.position;
const foot=s=>{ const F=keloIK[s]; return [F.planted?'down':'up',cm(F.ly-indoorTrip.pos.y),'far',cm(Math.hypot((F.planted?F.lx:F.tx)-keloGroup.position.x,(F.planted?F.lz:F.tz)-keloGroup.position.z))].join(' '); };
const W1=new Set(NORTH_BUILDING&&typeof wnMachineKeys==='function'?wnMachineKeys():[]);
const isN=d=>(d.building==='north'); const defs=Object.values(WORKSHOP_MACHINES).filter(d=>isN(d)===North&&d.at&&machineStand(d));
const floors=/\d/.test(MODE)?MODE.match(/\d/g).map(Number):North?[1,2,3,4]:[1,2,3], stops=[]; for(const f of floors){ const ds=defs.filter(d=>(d.floor||1)===f), step=Math.max(1,Math.floor(ds.length/3)); ds.filter((d,i)=>i%step===0).slice(0,3).forEach(d=>stops.push({floor:f,stand:machineStand(d),act:async ctx=>{ label=(North?'n':'w')+f; await ctx.wait(700); return true; }})); }
// (he starts at the building's own door: the walk over there is not part of this)
{ if (North && !wnBuilt.north) buildNorthBuilding3D(); const st=North?northBuildingSite():workshopSite(), o=siteToWorld(st,st.outside.x,st.outside.z,0); state.botPos={x:o.x,z:o.z}; state.targetPos={...state.botPos}; keloGroup.position.x=o.x; keloGroup.position.z=o.z; await wait(500); }
log('stops',stops.length); const plan={title:'Walking round',stops};
// (reports after 200 s at the latest, with where he is then)
out.r=await Promise.race([North?runNorthBuildingVisit(plan):goIntoWorkshop(plan),wait(200000).then(()=>'still going at '+JSON.stringify({f:workshopTrip.floor,p:indoorTrip.pos,path:indoorTrip.path,pivot:indoorTrip.pivot,mood:state.moodTitle}))]); out.R=R; return out;
