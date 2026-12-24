const x=require('./extra.cjs');
const src=x.dirt.play.toString();
const i=src.indexOf("  const spot = arg.at");
const mod=src.slice(0,i)+`
  await step('map', async()=>{ const ll=state.vehicles.find(v=>v.kind==='lowloader'); const rows=[]; let ms=0,n=0,mx=0;
    for(let z=arg.z0; z<=arg.z1; z+=9){ let r=''; for(let X=-54;X<=81;X+=9){ const c={x:X,z}; let k='.'; if(drvBadGround(X,z)) k='#'; else if(typeof inTownNoVehicles==='function'&&inTownNoVehicles(X,z)) k='t'; else if(llUnloadRoom(ll,ex,c)){ const a=window.__clock.real(); k=(await llUnloadSpot(ll,ex,[c]))?'Y':'n'; const q=window.__clock.real()-a; ms+=q;n++; mx=Math.max(mx,q);} r+=k; } rows.push(z+':'+r); }
    return JSON.stringify({rows,ms:Math.round(ms),n,mx:Math.round(mx),ll:[ll.x,ll.z],ex:[ex.x,ex.z],minZ:TOWN.minZ}); },3000000);
}`;
const p=(z0,z1)=>({...x.dirt,play:{toString:()=>mod},arg:{z0,z1},game:6000});
module.exports={mA:p(-80,-44),mB:p(-35,1),mC:p(-120,-85)};
