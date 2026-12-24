const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  await free(); const ex = await REG('A KX308");
const mod=src.slice(0,i)+`
  await free(); const v=await REG(arg.name); await wait(3000); await free(); const home={x:v.x,z:v.z,r:v.rotY};
  await step('size',async()=>'half '+drvSize(v,vehicleMeshes[v.id]).half.toFixed(2)+' home '+[v.x.toFixed(0),v.z.toFixed(0)]);
  for (const [n,X,z] of arg.to) { await step(n,()=>own(async()=>{ const r=await driveVehicle(v,{x:X,z},'Trip'); return (r!==false?'yes ':'false ')+v.x.toFixed(1)+','+v.z.toFixed(1); }),500000); await free(); }
  await step('home',()=>own(async()=>{ const r=await returnVehicleHome(v); return (r!==false?'yes ':'false ')+v.x.toFixed(1)+','+v.z.toFixed(1); }),500000);
}`;
const T=[['field',80,-40],['behind town',-20,-45],['field2',84,-50],['behind2',-40,-30]];
const p=name=>({...x.dirt,play:{toString:()=>mod},arg:{name,to:T},game:2400});
const DBG=mod.replace("await free(); const v=","const DN=[]; {const dn=drvNote; drvNote=function(w,e){DN.push(w+JSON.stringify(e||{}).slice(0,160)+'@'+state.botPos.x.toFixed(1)+','+state.botPos.z.toFixed(1)); return dn.apply(this,arguments);};} await free(); const v=").replace("v.z.toFixed(1); }),500000); await free(); }","v.z.toFixed(1)+' << '+DN.splice(0).filter(q=>/gap|fail|held|stuck|goal/.test(q)).join(' '); }),500000); await free(); }"); module.exports={wdd:{...p('A dump truck'),play:{toString:()=>DBG}},wmm:{...p('A concrete mixer truck'),play:{toString:()=>DBG}},wgg:{...p('A tandem-axle grain truck with a 20 ft box and roll tarp'),play:{toString:()=>DBG}},wd:p('A dump truck'),wm:p('A concrete mixer truck'),wg:p('A tandem-axle grain truck with a 20 ft box and roll tarp')};
