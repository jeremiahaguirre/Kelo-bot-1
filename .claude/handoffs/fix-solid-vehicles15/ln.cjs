const x=require('./extra.cjs'); const src=x.dirt.play.toString(); const i=src.indexOf("  await free(); const ex = await REG('A KX308");
const pre=src.slice(0,i).replace('async ({ step, arg, wait, free, own })','async ({ step, arg, wait, free, own, S })')+`
  await free(); const v=await REG(arg.name); await wait(4000); await free(); const m=vehicleMeshes[v.id], me=drvSize(v,m);`;
// poses round the hall's side wall: what the plan calls clear, and does the drawn body, leaned as the ground there, stand in something?
const scan=pre+`
  await step('scan',async()=>{ vsLookAt([{x:74,z:-140},{x:66,z:-150},{x:80,z:-150}],24); vsNearGrid(vsHigh(v)); const B=vehicleRideStateFor(m).halfBase; let n=0,clear=0,bad=0,worst=0,knewFlat=0,knewLean=0,most=0.04; const L=[]; S.hits.clear(); const keep=[m.position.clone(),m.rotation.clone()];
    for (let X=64;X<=74;X+=0.75) for (let Z=-160;Z<=-128;Z+=1) for (let k=0;k<16;k++) { const h=k*Math.PI/8, fx=Math.sin(h), fz=Math.cos(h); n++; if (vsPoseHits(v,X,Z,h,me,0)>0) continue; clear++; const a=(n&1)?0.04:-0.04; if (Math.abs(a)>0.35) continue;
      m.position.set(X,(wheelFloorAt(X+fx*B,Z+fz*B)+wheelFloorAt(X-fx*B,Z-fz*B))/2,Z); m.rotation.order='YXZ'; m.rotation.set(0,h-Math.PI/2,a); m.updateMatrixWorld(true); S.frames+=11; S.vehicles(33); let cm=0; for (const q of S.hits.values()) if (q.vehicle) cm=Math.max(cm,q.deep/1.6*100); S.hits.clear(); if (cm>0) { bad++; const q=o=>vsInDrawn(vsPlace(o,X,m.position.y,Z,m.rotation.y)).max>0.01; if(q(vsBoxes(v.id,m).out)) knewFlat++; if(typeof vsLeaned==='function'&&q(vsLeaned(v.id,m))) knewLean++; if (cm>worst) worst=cm; L.push([X,Z,k,+a.toFixed(3),Math.round(cm)].join('/')); } if(n%200===0) await wait(1); }
    m.position.copy(keep[0]); m.rotation.copy(keep[1]); S.events.clear(); S.done.length=0; return JSON.stringify({n,clear,bad,knewFlat,knewLean,worst:+worst.toFixed(1),most:+most.toFixed(3),L:L.slice(0,8)}); },400000);
}`;
// driven past that corner, both ways, from several places
const dr=pre+`
  const T=[[[69,-156,0],[70,-120]],[[68,-116,Math.PI],[68,-154]],[[70,-157,0.3],[80,-106]],[[66,-104,Math.PI],[72,-153]],[[66,-150,0],[68,-112]],[[65,-122,Math.PI],[84,-153]],[[60,-153,Math.PI/2],[70,-125]]]; let tilt=[0,0,0]; let n=0;
  for (const [a,b] of T) { Object.assign(v,{x:a[0],z:a[1],rotY:a[2]-Math.PI/2}); renderVehicles3D(); state.botPos={...boardingSpot(v)}; state.targetPos={...state.botPos}; v.fuel=100; v.wear=0; await wait(500); let near=99; const f={fn:()=>{ const q=vehicleMeshes[v.id]; if(q) { tilt=[Math.max(tilt[0],Math.abs(q.rotation.z)),Math.max(tilt[1],Math.abs(q.rotation.x))]; } if(q) near=Math.min(near,Math.hypot(q.position.x-74,q.position.z+140)); }}; keloFrameHooks.push(f);
    await step('drive '+(++n),()=>own(async()=>{ const r=await driveVehicle(v,{x:b[0],z:b[1]},'Trip'); return (r!==false?'yes ':'false ')+v.x.toFixed(1)+','+v.z.toFixed(1)+' nearest '+near.toFixed(1)+' most pitch, bank '+tilt.map(a=>a.toFixed(3)).join(','); }),300000); keloFrameHooks.splice(keloFrameHooks.indexOf(f),1); await free(); }
}`;
const P=(s,name='A dump truck')=>({...x.dirt,play:{toString:()=>s},arg:{name},game:1500});
module.exports={scan:P(scan),dr:P(dr)};
