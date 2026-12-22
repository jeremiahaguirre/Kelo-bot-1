// The solder machine and the test bench, run by themselves with a finished board and gadget: his hands against the lid, the board, the
// cradle; and pictures. Run with fix-ws-plasma-probes/look.cjs.
state.isBusy=true; for(let i=0;i<150&&(indoorTrip.active||state.isWalking);i++) await wait(100);
if (typeof printFailChance==='function') printFailChance=()=>0; elGameMin=n=>n*2500; const w=workshopState();
const out={titles:{},warn:[]}; const cw=console.warn; console.warn=(...a)=>{ if(!String(a[0]).startsWith('GL')) out.warn.push(a.map(x=>x&&x.stack?x.stack.slice(0,300):String(x)).join(' ').slice(0,400)); cw(...a); }; const plan=WORKSHOP_MACHINES.pcbline.plan({}), solder=plan.stops.find(s=>s.key==='wave'); let stop=false, last=null, big=0;
const fl=wsFloorY(2), at=(x,y,z)=>V(WORKSHOP_SITE.x+x,WORKSHOP_PAD_Y+fl+y,WORKSHOP_SITE.z+z);
const shot=async n=>shootW(n,at(-1.2,3.1,2.6),at(0.0,1.3,6.6),58,800,500);
const m=(async()=>{ while(!stop){ await keloNextFrame(); if(!indoorTrip.active) continue; keloGroup.updateMatrixWorld(true); const t=state.moodTitle||'', L=keloLeftHand.getWorldPosition(V()), R=keloRightHand.getWorldPosition(V()); const k=keloReach.fn&&keloReach.held?keloReach.fn():null; if(!k) continue;
  const P=k.isVector3?[k]:[k.l,k.r].filter(Boolean); P.forEach(p=>{ const d=Math.min(L.distanceTo(p),R.distanceTo(p))/1.6*100, e=out.titles[t]=out.titles[t]||{n:0,end:0,min:99}; e.n++; e.end=Math.round(d); e.min=Math.min(e.min,Math.round(d)); }); } })();
const res=await goIntoWorkshop({title:'probe',stops:[{floor:2,key:'esd',act:async ctx=>{ const b=elNewBoard(); elBoardStage(b,{parts:10}); await elSetOnBench(ctx,'board','board',b); await wshTake(b); return true; }},
 {...solder,act:async ctx=>{ const r=await solder.act({...ctx,animate:async(ms,f)=>ctx.animate(ms,f)}); await shot('solder'); return r; }},
 {floor:2,key:'esd',act:async ctx=>{ const box=elEnclosure('orange'); box.userData.elBox=true; await elSetOnBench(ctx,'box','box',box); out.tested=await elTestIt(ctx,box,GADGETS[0]); await shot('test'); const c=box.getWorldPosition(V()); out.boxAt=[r2(c.x-WORKSHOP_SITE.x),r2(c.y-WORKSHOP_PAD_Y-fl),r2(c.z-WORKSHOP_SITE.z)]; return true; }}]});
stop=true; await m; out.res=res; out.solderAt=wsModels.wave?1:0; return out;
