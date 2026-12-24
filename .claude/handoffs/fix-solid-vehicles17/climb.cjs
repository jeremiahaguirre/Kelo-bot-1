const x=require('./extra.cjs'); let s=x.towjob.play.toString().replace('async ({ step, arg, wait, free, own })','async ({ step, arg, wait, free, own, S })');
s=s.slice(0,s.indexOf("await free(); const v = await REG"))+`
 window.__cut=6000; await free(); const v=await REG(arg.name); await wait(3000); await free();
 Object.assign(v,{x:arg.at[0],z:arg.at[1],rotY:arg.at[2]}); renderVehicles3D(); await wait(800);
 const R=[], P=new THREE.Vector3(), sr=keloCabStepRoot; let off=null;
 if (arg.offs) keloCabStepRoot=function(C,n,out){ const r=sr(C,n,out); if(off!==null&&C.m===vehicleMeshes[v.id]) r.z=C.A[n].z+C.side*off; return r; };
 for (const o of arg.offs||[null]) { off=o; await step('climb '+o,()=>own(async()=>{ state.riding=null; state.botPos={...boardingSpot(v)}; state.targetPos={...state.botPos}; await wait(600);
  let hand={in:9,out:9}, foot=0, cur='in'; const f={fn:()=>{ const C=keloCabOf(vehicleMeshes[v.id]); if(!C||!C.grab||!C.door) return; (C.door==='l'?keloLeftHand:keloRightHand).localToWorld(P.set(0,-KELO_PALM,0)); hand[cur]=Math.min(hand[cur],P.distanceTo(C.grab.getWorldPosition(new THREE.Vector3()))/1.6); }}; keloFrameHooks.push(f);
  S.hits.clear(); const rep=()=>{ const M={}; let t=0; for(const h of S.hits.values()){ if(!/^boarding/.test(h.how)) { M['!'+h.what.slice(0,20)]=(h.deep/1.6*100).toFixed(1); continue; } t+=h.ms; const k=h.part+' '+h.what.slice(0,14); if(!M[k]||M[k].d<h.deep) M[k]={d:h.deep,ms:(M[k]?M[k].ms:0)+h.ms}; else M[k].ms+=h.ms; } S.hits.clear(); return (t/1000).toFixed(1)+'s '+Object.entries(M).map(([k,e])=>k+(e.d?' '+(e.d/1.6*100).toFixed(1)+'cm '+(e.ms/1000).toFixed(1):' '+e)).join(', '); };
  const b=await wnBoard(v); await wait(4500); const A=rep(); cur='out'; await wnPark(v); await wait(4000); const B=rep(); keloFrameHooks.splice(keloFrameHooks.indexOf(f),1);
  return b+' IN '+A+' || OUT '+B+' || hand on grab '+(hand.in*100).toFixed(0)+'/'+(hand.out*100).toFixed(0); }),60000); await free(); }
}`;
const mk=(name,offs,at=[63.5,-44,1.776])=>({...x.towjob,arg:{name,offs,at},play:{toString:()=>s},game:400});
const O=[0.1,0.2,0.3,0.4,0.5];
module.exports={cw:mk('A heavy wrecker tow truck',O),cd:mk('A dump truck',O),cm:mk('A concrete mixer truck',O),cg:mk('A grain truck',O),cp:mk('A pickup truck',[null]),cl:mk('A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer',O),
 nw:mk('A heavy wrecker tow truck',[null,null])};
