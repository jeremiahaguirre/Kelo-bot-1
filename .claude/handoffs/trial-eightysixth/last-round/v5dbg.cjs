const b=require('./solid-parts-vehicles.cjs').v5b; const s=b.play.toString(); const i=s.indexOf('{',s.indexOf('=>'))+1;
const add=`
 const DBG=[]; window.__dbg=DBG; let n=0; const near=(x,z)=>{ const L=[]; for(const v of state.vehicles) if(Math.hypot(v.x-x,v.z-z)<16) L.push('V '+v.name.slice(0,28)+' '+v.x.toFixed(1)+','+v.z.toFixed(1)+','+(v.rotY||0).toFixed(2)); for(const o of worldObstacles) if(Math.hypot(o.x-x,o.z-z)<13) L.push('O '+(o.name||o.kind||o.id||o.what||'?')+' '+o.x.toFixed(1)+','+o.z.toFixed(1)+' '+(o.r!==undefined?'r'+(+o.r).toFixed(2):(+o.hw).toFixed(1)+'x'+(+o.hd).toFixed(1))); return L.join('; '); };
 { const d=drvNote; drvNote=function(w,e){ if(w==='held'&&n++<2){ DBG.push('HELD '+JSON.stringify(e)+' pose '+[state.botPos.x,state.botPos.z,state.botRotY].map(q=>q.toFixed(2))+' NEAR '+near(state.botPos.x,state.botPos.z)); } else if(w!=='held') DBG.push(w+JSON.stringify(e||{}).slice(0,120)); return d.apply(this,arguments); }; }
 const T=[]; let c=0; keloFrameHooks.push({fn:()=>{ if(state.riding&&c++%45===0&&state.botPos.x<75&&state.botPos.z>-40) T.push(state.botPos.x.toFixed(0)+','+state.botPos.z.toFixed(0)); }});
`;
module.exports={v5dbg:{...b,play:{toString:()=>s.slice(0,i)+add+s.slice(i).replace(/\}\s*;?\s*$/,m=>`; await step('DBG',async()=>{window.__cut=6000; return DBG.join(' | ')+' WAY '+T.join(' ')+' AT62 '+near(62.1,1.4);},1000); `+m)}}};
