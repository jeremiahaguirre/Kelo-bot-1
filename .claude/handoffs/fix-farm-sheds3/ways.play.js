// {"kinds":["tractor","bigtractor"]}: each machine out of its bay, past the shed to the first field's gate side and home again; how it went, how long, how far off its bay (NODRAW=1, on two builds)
H.hold(); H.farm(); state.isPracticing = state.isBusy = false; state.health = state.fullness = 100; await H.go(3000); await H.until(() => !farmGateRt.busy, 60000); const L = [];
for (const k in FARM_MACHINES) { const v = farmMachineOf(k); if (v) { v.fuel = 95; v.wear = 0; } } for (const k of ['farmtractor', 'farmbigtractor', 'combine', 'graintruck']) state.knowHow[k] = state.knowHow[k] || { at: Date.now(), done: true, learned: true };
for (const k of arg.kinds) {
  if (!farmMachineOf(k)) { state.belongings.push({ name: FARM_MACHINES[k].ask, category: 'vehicle' }); registerVehicle(FARM_MACHINES[k].ask); renderVehicles3D(); await H.go(6000); const n = farmMachineOf(k); if (n) n.fuel = 95; }
  const v = farmMachineOf(k); if (!v) { L.push(k + ' not there'); continue; } const home = farmBay(v.kind); if (!home) { L.push(k + ' no bay'); continue; } v.x = home[0]; v.z = home[1]; v.rotY = home[2]; state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; await H.go(2000);
  for (const [w, p] of [['out', farmWorld(...(arg.to || [30, 10]))], ['home', { x: home[0], z: home[1] }]]) {
    const t = C.now; let done = false, r = null; state.isBusy = false; state.isPracticing = true; H.free = false; farmBusy = 'probe';
    farmDrive(v, p, 1, 200000).then(q => { done = true; r = q; }, e => { done = true; r = String(e).slice(0, 200); }); let far = 0, k0 = C.now; while (!done && C.now - t < 260000) { await H.go(1000); if (C.now - k0 > 40000) { k0 = C.now; H.say(`${k} ${w} ${Math.round((C.now - t) / 1000)} s at ${v.x.toFixed(0)},${v.z.toFixed(0)} riding ${state.riding === v.id}`); } } farmBusy = null;
    H.say(`${k} ${w}: ${done ? JSON.stringify(r) : 'not there'} in ${Math.round((C.now - t) / 1000)} s, ${Math.hypot(v.x - p.x, v.z - p.z).toFixed(1)} u off${solid.gave ? ' gave ' + JSON.stringify(solid.gave).slice(0, 80) : ''}`);
  }
  farmUnboard(v); await H.go(4000);
}
return L.join("; ") + "done";
