let on=true; (async()=>{ while(on){ await wait(6000); const v=state.vehicles.find(q=>q.id===state.riding); await say([S.real?"":"", "he "+state.botPos.x.toFixed(1)+","+state.botPos.z.toFixed(1), "to "+state.targetPos.x.toFixed(1)+","+state.targetPos.z.toFixed(1), "ride "+(v?v.name.slice(0,12):"-"), "gate "+farmGateRt.k.toFixed(2)+(farmGateRt.busy?" busy":""), "path "+(currentPath||[]).length, "spd "+state.ridingSpeed, "hit "+(solid.hit&&solid.hit.o&&solid.hit.o.name), "fuel "+(v?v.fuel:"")].join(" | ")); } })();
const REG = async n => { if (!state.vehicles.some(v => v.name === n)) { state.belongings.push({ name: n, category: 'vehicle' }); registerVehicle(n); renderVehicles3D(); await wait(6000); } return state.vehicles.find(v => v.name === n); };
const W = farmWorld(30, 10), O = { x: 270, z: -22 };
for (const n of [FARM_MACHINES.combine.ask]) {
  const v = await REG(n), home = { x: v.x, z: v.z, rotY: v.rotY }; Object.assign(v, O, { rotY: 0, fuel: 100 }); state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; await wait(3000);
  for (const [w, p] of [['in', W], ['out', O]]) await step(n + ' ' + w, async () => { farmBusy = null; state.isBusy = false; const ok = await (async f => { state.isPracticing = true; return f(); })(async () => { farmBusy = 'probe'; try { return await farmDrive(v, p); } finally { farmBusy = null; } }); for (let i = 0; i < 200 && farmGateRt.busy; i++) await wait(250); return ok + ' at ' + v.x.toFixed(1) + ',' + v.z.toFixed(1) + ' off ' + Math.hypot(v.x - p.x, v.z - p.z).toFixed(1) + (solid.gave ? ' gave ' + JSON.stringify(solid.gave) : ''); }, 240000);
  await farmUnboard(v); Object.assign(v, home); await wait(1500);
}
on=false;
