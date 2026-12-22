const rows = [];
for (const d of Object.values(WORKSHOP_MACHINES)) { if (!d.at) continue; if (d.building==='north' ? d.floor!==2 : !(d.floor===2 || ['printbench','fdm','sla','wash'].includes(d.key))) continue;
  const s = machineStand(d); let bb='';
  if (d.building!=='north') { const m = wsBuildModel(d); await wait(150); if (m) { m.updateMatrixWorld(true); const B=new THREE.Box3().setFromObject(m), z=B.getSize(V()); bb=[z.x,z.y,z.z].map(v=>(v/1.6*1000).toFixed(0)).join('x'); } }
  rows.push([d.building||'w',d.floor,d.key,'at',r2(d.at.x),r2(d.at.z),r2(d.at.ry||0),'size',r2(d.size.w),r2(d.size.h),r2(d.size.d),'stand',r2(s.x),r2(s.z),'mm',bb].join(' ')); }
await wait(3000);
log('adult', KELO_ADULT, 'hand', KELO_PROPS.hand, 'shoulder', KELO_SHOULDER.y);
await shoot('f2-top', [-1,WS_F2+7,0.01],[-1,WS_F2,0],90);
return rows;
