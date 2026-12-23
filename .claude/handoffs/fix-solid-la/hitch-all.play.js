// Every implement hitched, taken out into the yard and put back, by the machine that works with it: PLAY=hitch-all bash field-run.sh <tag> <_site> <save.json> none <trace> plough,disc drill,sprayer ...
// @TO@: where he takes it, xm, dm (84,30: the South field) ; @OPS@: the implements ; @START@: none, or the implement on the tractor at the start; @TRACE@: 1 = his way, a line a step
const F = farmState(), X = farm2State(), OPS = '@OPS@'.split(','), START = '@START@', loc = v => { const q = farmLocalOf(v.x, v.z); return q.xm.toFixed(1) + ' ' + q.dm.toFixed(1); };
state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now(), netnode: Date.now() }); state.health = state.fullness = 100;
for (const k in FARM_MACHINES) { const v = farmMachineOf(k); if (v) { v.fuel = 95; v.wear = 0; } } for (const k in FARM_SUPPLIES) F.stock[k] = Math.max(5000, F.stock[k] || 0);
for (const k of ['farmtractor', 'farmbigtractor', 'combine', 'graintruck']) state.knowHow[k] = state.knowHow[k] || { at: Date.now(), done: true, learned: true };
F.hitch = START === 'none' ? null : { vid: farmMachineOf('tractor').id, impl: START }; F.combineT = F.cartT = F.truckT = 0; farmRenderImplements(); farmWeatherWait = () => null; await wait(3000);
const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0), tell = s => console.log('~' + sec() + ' ' + s), jumps = [], at = {}; let on = true, was = '', hit = '', seen = 0;
(async () => { while (on) { at.n = at.n || 0; const m = state.riding && state.vehicles.find(v => v.id === state.riding), h = F.hitch ? F.hitch.impl : '-', s = [m ? m.name.slice(2, 12) : 'foot', loc(state.botPos), (state.botRotY || 0).toFixed(1), h, 'to ' + loc(state.targetPos), farmImplState.strip ? 'strip' : ''].join(' ');
  if (@TRACE@ && s !== was && ++seen % @TRACE@ === 0) tell(s); was = s; for (; drvLog.length > (at.n || 0); at.n++) { at.n = at.n || 0; if (@TRACE@) tell('   ' + JSON.stringify(drvLog[at.n]).slice(0, 260)); } if (drvLog.length < at.n) at.n = drvLog.length;
  // (an implement moves by itself: when it is hitched or set down, or when it is on nothing)
  for (const k in farmImplMeshes) { const p = farmImplMeshes[k].position, a = at[k], d = a ? Math.hypot(p.x - a.x, p.z - a.z) : 0; if (d > 0.3 && (h !== hit || k !== h) && !(k === 'header' && F.headerOn)) jumps.push(k + ' ' + d.toFixed(1)); at[k] = { x: p.x, z: p.z }; } hit = h; await wait(100); } })();
const uses = k => { const o = Object.entries(FARM_OPS).find(([, q]) => q.impl === k); return k === 'header' ? 'combine' : !o ? (FARM_IMPLEMENTS[k].stage2 ? 'compact' : 'tractor') : o[1].machine === 'compact' ? 'compact' : (o[0] === 'plough' || o[0] === 'disc') ? 'bigtractor' : 'tractor'; };
for (const k of OPS) { const v = farmMachineOf(uses(k)); await step(k, async () => { const a = Date.now(); jumps.length = 0; const r = await own(() => farm2Locked(async () => { const out = [], hw = () => (state.botRotY % 6.283).toFixed(2);
    if (k === 'header') { out.push(await farmAtCoupling(v, k), loc(state.botPos), hw()); F.headerOn = true; farmImplState.coupling = null; await wait(300); } else out.push(await farmHitch(v, k), loc(state.botPos), hw());
    out.push('out', await farmDrive(v, farmWorld(...[@TO@])));
    if (k === 'header') { out.push(await farmAtCoupling(v, k), loc(state.botPos), hw()); F.headerOn = false; farmRenderImplements(); await farmClearOf(v, k); } else out.push(await farmUnhitch(), loc(state.botPos), hw());
    out.push('parked', await farmPark(v), loc(v)); return out; })); const s = k + ': ' + JSON.stringify(r) + ' ' + ((Date.now() - a) / 1000).toFixed(0) + ' s, moved by itself: ' + jumps.join('; '); tell('## ' + s); return s; }, 400000); }
on = false;
