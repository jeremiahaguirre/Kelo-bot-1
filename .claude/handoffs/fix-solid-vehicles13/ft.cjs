const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  await free(); const ex = await REG('A KX308");
const mod=src.slice(0,i)+`
  await free(); const v=await REG(arg.name); await wait(3000); await free(); const home={x:v.x,z:v.z,r:v.rotY};
  await step('size',async()=>'half '+drvSize(v,vehicleMeshes[v.id]).half.toFixed(2)+' home '+[v.x.toFixed(0),v.z.toFixed(0)]);
  for (const [n,X,z] of arg.to) { await step(n,()=>own(async()=>{ const r=await driveVehicle(v,{x:X,z},'Trip'); return (r!==false?'yes ':'false ')+v.x.toFixed(1)+','+v.z.toFixed(1); }),500000); await free(); }
  await step('home',()=>own(async()=>{ const r=await returnVehicleHome(v); return (r!==false?'yes ':'false ')+v.x.toFixed(1)+','+v.z.toFixed(1); }),500000);
}`;
const F=mod.replace("await free(); const v=","const FM=[]; {const f=animateDiorama; animateDiorama=function(...a){const t=window.__clock.real(); try{return f.apply(this,a);}finally{FM.push(window.__clock.real()-t);}};} const stat=()=>{const q=FM.splice(0).sort((a,b)=>a-b),n=q.length; return ' FRAMES '+n+' mean '+(q.reduce((a,b)=>a+b,0)/n).toFixed(2)+' p50 '+q[n>>1].toFixed(1)+' p95 '+q[Math.floor(n*.95)].toFixed(1)+' p99 '+q[Math.floor(n*.99)].toFixed(1)+' max '+q.slice(-4).map(x=>x.toFixed(0)).join('/');}; await free(); const v=").replace("+v.z.toFixed(1); }),500000); await free(); }","+v.z.toFixed(1)+stat(); }),500000); await free(); FM.length=0; }");
const T=[['north yard',72,-112],['quarry',-175,-178],['field',80,-40]];
const p=(name,to)=>({...x.dirt,play:{toString:()=>F},arg:{name,to},game:2400});
module.exports={fw:p('A dump truck',T),fl:p('A dump truck',[T[0],T[2]])};