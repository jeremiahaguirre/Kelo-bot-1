// q:drops: LA built, the excavator broken at (100,-22): the room of the whole yard, and every place round the garage hall's tow spot where the rig could stand to let it down
const run = `(async () => { const v = state.vehicles.find(q => q.kind === 'lowloader'), e = state.vehicles.find(q => q.kind === 'excavator'), home = homeBayFor(v), a = home.rotY || 0;
 Object.assign(e, { x: 100, z: -22, rotY: 0, fuel: 60 }); e.broken = { at: Date.now(), why: 'Dead battery', part: 'battery', x: e.x, z: e.z }; renderVehicles3D(); await wait(3000);
 const to = maintTowSpot(e, null, 'battery'); for (const p of [v, e, { x: to.x, z: to.z + 6 }]) await llLookOver(p);
 const from = { x: v.x, z: v.z, h: (v.rotY || 0) + Math.PI / 2 }, goal = { x: home.x - Math.cos(a) * LL_RUN_IN, z: home.z + Math.sin(a) * LL_RUN_IN, h: a + Math.PI / 2, on: LL_RUN_IN }; const u = vehicleMeshes[v.id].userData;
 const gl = parkBody(e, vehicleMeshes[e.id]).len / 2 + 0.8 * HV_U, out = [];
 for (const f of [{ x: to.x, z: to.z }, { x: to.x, z: to.z + 6 }]) { const D = await articInSlices(llDropsSteps(v, e, f, 0)); for (const c of D) for (const run of [LL_RUN_IN, LL_SHORT_RUN]) for (const q of llUnloadPoses(v, c, gl, LL_TRANSPORT_HEADS, run, true, e)) out.push({ f: [f.x, f.z], c: [Math.round(c.x), Math.round(c.z)], r: c.r, on: await llTracksOn(e, { x: c.x, z: c.z, r: 1 }, f), run, d: q.d, w: q.w, h: q.h }); }
 const room = articRoom(v, from, [-240,-160,-80,0,80].flatMap(z => [{ x: 230, z }, { x: -170, z }]), LL_ROUND, llHighWith(v, e)); let s = '', x0 = -170, x1 = 230, z0 = -250, z1 = 90;
 for (let z = z0; z <= z1; z += 0.5) { for (let x = x0; x <= x1; x += 0.5) s += room(x, z); if (z % 5 === 0) await wait(1); }
 return JSON.stringify({ from, goal, home, to, out, ax: u.llAxle, art: u.llArtic, x0, x1, z0, z1, s }); })()`;
require('fs').writeFileSync(__dirname + '/drops.json', JSON.stringify({ 'q:drops': { run, day: 200, hour: 9 } }));
