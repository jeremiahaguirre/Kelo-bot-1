// From home to the farm and back, on foot and with the grain truck, LA on (its railway runs by the plants): SAVE=<save with laExpansion> node dbg.cjs <_site> gate-la.play.js
const loc = p => p.x.toFixed(1) + ',' + p.z.toFixed(1), F = farmState(); state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now(), netnode: Date.now() }); state.health = state.fullness = 100;
for (const k in FARM_MACHINES) { const v = farmMachineOf(k); if (v) { v.fuel = 95; v.wear = 0; } } state.knowHow.graintruck = { at: Date.now(), done: true, learned: true }; await wait(3000);
say('LA on ' + (typeof laExpansionOn === 'function' && laExpansionOn()) + ', rail ' + Boolean(typeof railProfile !== 'undefined' && railProfile) + ', farm ' + F.site.id + ' at ' + loc(farmGatePoint()));
const home = { x: -14, z: 4 }, yard = farmWorld(40, 18), t = farmMachineOf('truck'); let last = null, jump = 0, on = true; state.botPos = { ...home }; state.targetPos = { ...home }; await wait(1500);
(async () => { while (on) { const p = keloGroup.position; if (last) jump = Math.max(jump, Math.hypot(p.x - last.x, p.z - last.z)); last = { x: p.x, z: p.z }; await wait(50); } })();
const leg = (what, f, to) => step(what, async () => { const a = Date.now(); jump = 0; const r = await own(async () => { farmBusy = 'probe'; state.isPracticing = true; try { return await f(); } finally { farmBusy = null; state.isPracticing = false; } }); return `${r} at ${loc(state.botPos)}, ${Math.hypot(state.botPos.x - to.x, state.botPos.z - to.z).toFixed(1)} u off, ${((Date.now() - a) / 1000).toFixed(0)} s, most in 50 ms ${jump.toFixed(2)} u ` + JSON.stringify(drvLog.slice(-2)).slice(0, 200); }, 600000);
await leg('on foot to the farm', () => farmGo(yard, 400000), yard);
await leg('on foot home', () => farmGo(home, 400000), home);
await leg('on foot to the farm again', () => farmGo(yard, 400000), yard);
const road = { x: 200, z: -22 };
await leg('truck out past the plants', () => farmDrive(t, road, 1, 400000), road);
await leg('truck back to its bay', () => farmPark(t), t);
on = false;
