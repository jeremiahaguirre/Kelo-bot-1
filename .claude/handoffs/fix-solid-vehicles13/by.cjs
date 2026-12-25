const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  const spot = arg.at");
const mod=src.slice(0,i)+`
 state.toolInventory.push('A sturdy shovel','A jackhammer'); const n0=state.digSites.length;
 const S=[]; setInterval(()=>{ const t=String(state.speechBubble).slice(0,200); if(S[S.length-1]!==t) S.push(t); },200);
 await step('asked',()=>own(async()=>{ const g=window.__clock.now; let first=null; const w=setInterval(()=>{ if(!first && /instead/.test(state.speechBubble)) first=Math.round(window.__clock.now-g); },33); const r=await digAt(arg.at[0],arg.at[1],'Decided to Dig',{asked:true}); return r+' said after '+first+' ms, sites '+JSON.stringify(state.digSites.map(s=>[s.x,s.z,s.depth,s.dirt]))+' SAID '+S.slice(0,9).join(' / '); }),900000);
}`;
const p=at=>({...x.dirt,play:{toString:()=>mod},arg:{at},game:950});
module.exports={y1:p([25,-28]),y2:p([-20,-30])};
