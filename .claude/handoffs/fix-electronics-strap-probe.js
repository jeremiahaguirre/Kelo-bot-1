// The wrist strap and the microscope bench, live: node fix-ws-plasma-probes/look.cjs fix-electronics-strap-probe.js <shots>
state.isBusy = true; for (let i=0;i<150&&(indoorTrip.active||state.isWalking);i++) await wait(100);
let vt=performance.now(); const ep=Date.now()-vt; performance.now=()=>vt; Date.now=()=>Math.round(ep+vt);
const out={big:[]}; let stop=false, last=null, phase='', n=0; const st=()=>wsModels.esd&&wsModels.esd.userData.strap, st2=()=>wsModels.scopebench&&wsModels.scopebench.userData.strap;
const P=o=>o.getWorldPosition(V()), hands={};
const cam=async name=>{ const c=keloGroup.localToWorld(V(-1.3,2.2,0.1)), a=keloGroup.localToWorld(V(0,1.25,0.55)); await shootW(name,c,a,50); };
const loop=(async()=>{ while(!stop){ await keloNextFrame(); vt+=1000/30; if(!phase) continue; const s=/scope/.test(phase)?st2():st(); if(!s) continue; const p=P(s.band);
  if(last&&last.s===s){ const d=p.distanceTo(last.p)/1.6*100; if(d>7) out.big.push([phase,state.moodTitle.slice(0,20),EL_STRAP.worn===s,+d.toFixed(1)]); out.max=Math.max(out.max||0,d);} last={p,s}; { const g=P(keloLeftHand).distanceTo(p)/1.6*100|0, w=P(keloRightHand).distanceTo(p)/1.6*100|0; (out.tr=out.tr||[]).push(phase[0]+(EL_STRAP.worn===s?'W':'-')+g+'/'+w); }
  if(/Clipping|Hanging/.test(state.moodTitle)&&EL_STRAP.worn!==s) { const d=P(keloLeftHand).distanceTo(p)/1.6*100; (hands[state.moodTitle]=hands[state.moodTitle]||[]).push(d); }
}})();
const act=async ctx=>{ phase='esd'; await elStrap(ctx,true); out.on=!!EL_STRAP.worn; await cam('on'); await ctx.wait(500); await elStrap(ctx,false); out.off=!EL_STRAP.worn; await cam('off');
  phase='scope'; last=null; const b=elNewBoard(); elBoardStage(b,{milled:true,paste:true,parts:99}); ctx.model.add(b); b.position.set(0,EL_TOP,0.47); await wshTake(b); elGameMin=()=>1500;
  const p=elScopeCheck(ctx,b,true); let shot=0; const w=(async()=>{ while(!stop){ await keloNextFrame(); if(!shot&&/Reworking/.test(state.moodTitle)){shot=1; await ctx.wait(900); await cam('rework');} if(shot===1&&/Looking/.test(state.moodTitle)){shot=2; await ctx.wait(900); out.knobGap=[keloLeftHand,keloRightHand].map((h,i)=>P(h).distanceTo(wshWorld(wsModels.scopebench,(i?1:-1)*0.088,EL_TOP+0.496,EL_SCOPE.z*WSH_U+0.432))/1.6*100|0); await cam('scope'); return;} } })();
  out.check=await p; phase=''; await wshLetGo(); return true; };
out.trip=await goIntoWorkshop({title:'strap test',stops:[{key:'esd',floor:2,act}]}); stop=true;
out.gapCm=Object.fromEntries(Object.entries(hands).map(([k,a])=>[k,{n:a.length,first:a[0]|0,lateMax:+Math.max(...a.slice(Math.min(20,a.length-1))).toFixed(1)}]));
out.nbig=out.big.length; out.big=out.big.slice(0,8); out.tr=out.tr.filter((x,i)=>i%6===0).slice(0,34).join(' '); return out;
