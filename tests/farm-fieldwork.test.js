'use strict';
// The farm's field work runs through (2026-12-23): room for every machine and implement, a strip that starts lined up, and
// nothing soft that holds a tractor. Played on the whole bundle in node; live: .claude/handoffs/fix-solid-la/field-all.sh.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const J = async code => JSON.parse(await run(`(async () => JSON.stringify(await (async () => { ${code} })()))()`));
const FARM = `state.vehicles = []; state.farm = farmDefaultState(); const F = farmState(); F.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; }); farmMakeFields();`;

it('every farm machine has room in its bay, before and behind it, and stands in no building and no pen', async () => {
  const r = await J(`${FARM} const M = Object.values(FARM_MACHINES).map(m => { const t = vehicleTypeFor(m.ask), b = parkingSlotsFor(t, m.ask); return { kind: t.kind, n: b.length, box: parkRoomBox(parkRoomOf(t.kind, { name: m.ask, kind: t.kind }), b[0][0], b[0][1], b[0][2] || 0) }; });
    const bad = []; M.forEach((a, i) => { if (a.n !== 1) bad.push(a.kind + ' has ' + a.n); M.slice(i + 1).forEach(b => { if (vsInto(a.box, b.box, 1.5) > 0) bad.push(a.kind + ' / ' + b.kind); }); });
    const R = Object.keys(FARM_BUILDINGS).filter(k => !FARM_BUILDINGS[k].inside).map(k => [k, farmBuildingRect(k)]).concat(['pen', 'run', 'orchard', 'pasture'].map(k => { const q = farm2RectWorld(FARM2_LAYOUT[k]); return [k, { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, hw: (q.x1 - q.x0) / 2, hd: (q.z1 - q.z0) / 2 }]; }));
    M.forEach(a => R.forEach(([k, q]) => { if (vsInto(a.box, { x: q.x, z: q.z, ux: 1, uz: 0, hl: q.hw, hw: q.hd }, 0) > 0) bad.push(a.kind + ' in ' + k); })); return bad;`);
  assert.deepEqual(r, []);
});

it('a combine or a truck saved in one of the four old bays stands in its own after a load, once', async () => {
  const r = await J(`${FARM} const s = farmBuildingRect('shed'), at = [-16, -6, 4, 14].map(x => [s.x + x * FARM_U, s.z + s.hd + 6 * FARM_U]); const V = ['tractor', 'bigtractor', 'combine', 'truck'].map((k, i) => { const n = FARM_MACHINES[k].ask, v = { id: k, name: n, kind: vehicleTypeFor(n).kind, x: at[i][0], z: at[i][1], rotY: 0 }; state.vehicles.push(v); return v; });
    farmMigrateSave(); const off = V.map(v => { const b = farmBay(v.kind); return Math.hypot(v.x - b[0], v.z - b[1]) + Math.abs((v.rotY || 0) - b[2]); }), was = JSON.stringify(state.vehicles); return { off, again: farmMigrateSave(), same: JSON.stringify(state.vehicles) === was };`);
  assert.ok(r.off.every(d => d < 1), JSON.stringify(r)); assert.equal(r.again, null); assert.ok(r.same);
});

it('the grain changes over on the field road beside the field, not in the cattle pen', async () => {
  const r = await J(`${FARM} const P = farm2RectWorld(FARM2_LAYOUT.pen); return F.fields.map(f => { const { spot, combine } = farmUnloadSpots(f), a = farmLocalOf(spot.x, spot.z), c = farmLocalOf(combine.x, combine.z); return { pen: spot.x - P.x1, side: Math.hypot(a.xm - c.xm, a.dm - c.dm), field: f.x0 - spot.x }; });`);
  r.forEach(q => { assert.ok(q.pen > 4 && q.side > 6 && q.side < 9 && q.field > 0, JSON.stringify(q)); });
});

it('with no room to turn at the end he goes round over the field and backs to the start, facing along the strip', async () => {
  const r = await J(`${FARM} const f = F.fields[0], me = { v: { id: 't' }, turnR: 5, len: 8, half: 1.8 }, out = []; drvOtherVehicles = () => []; drvOffGridGrade = () => false; worldObstacles = [];
    for (const dir of [1, -1]) for (const h of [0, 1.6, 3.1, -1.6]) { const goal = { x: dir > 0 ? f.x0 : f.x1, z: (f.z0 + f.z1) / 2 }; state.botPos = { x: goal.x, z: goal.z + 6 }; state.botRotY = h;
      worldObstacles = [{ x: goal.x - dir * 9, z: goal.z, hw: 2, hd: 40, rot: 0 }]; const p = farmRoundPath(me, goal, dir); if (!p) { out.push([dir, h, 'none']); continue; }
      const e = p[p.length - 1], wall = Math.min(...p.map(q => (q.x - worldObstacles[0].x) * dir)), step = Math.max(...p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.z - p[i].z)));
      if (Math.hypot(e.x - goal.x, e.z - goal.z) > 0.05 || Math.abs(manWrap(e.h - dir * Math.PI / 2)) > 1e-6 || wall < 2 + 1.8 || step > 0.36) out.push([dir, h, e, wall, step]); } return out;`);
  assert.deepEqual(r, []);
});

it('at the start of a strip but facing wrong is no arrival: the curve is driven to its end', async () => {
  const r = await J(`const v = { id: 't' }; state.riding = 't'; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; const path = [{ x: 0, z: 0, h: 0 }, { x: 0, z: 0, h: 1.5 }], real = farmDrive, timer = setTimeout; let drives = 0, ends = false, waits = 0; farmDrive = async () => { drives++; return true; };
    // (the bundle's timers are dead in node: this one goes on at once, and the curve is at its end at the third look)
    setTimeout = f => { if (++waits === 3) { state.botRotY = 1.5; ends = manState.traj === path; manState.traj = null; } Promise.resolve().then(f); }; try { const ok = await farmFollow(v, { x: 0, z: 0 }, path); return { ok, drives, ends, h: state.botRotY }; } finally { farmDrive = real; setTimeout = timer; state.riding = null; }`);
  assert.deepEqual(r, { ok: true, drives: 2, ends: true, h: 1.5 });
});

it('the weeds give way, and a field that is worked has no survey stakes in it', () => {
  const src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
  assert.match(src('farm.js'), /'farmWeeds:' \+ f\.id;[^\n]*\n\s*im\.userData\.solidPass = /);
  assert.match(src('farmland.js'), /FARM_FIELDS_LAYOUT\.filter\(L => !worked\(/);
});

it('an implement stays where he sets it down, is fetched from there, and is drawn up to the hitch instead of set on it (BUG-308)', async () => {
  const r = await J(`${FARM} F.owned.plough = true; const m = farmImplMeshes.plough = { position: { x: 0, z: 0 }, rotation: { y: 0 } }, spot = farmImplParkSpot('plough'), h = farmImplFacing('plough');
    F.hitch = { vid: 't', impl: 'plough' }; m.position.x = spot.x + 1.5; m.position.z = spot.z - 2; m.rotation.y = h - Math.PI / 2 + 0.2;
    const goal = farmImplGoal('plough'); farmImplSetDown('plough'); F.hitch = null; const at = farmImplPose('plough'), c = farmCouplingPoint('plough');
    const straight = { d: Math.hypot(c.x - at.x, c.z - at.z), h: Math.atan2(c.x - at.x, c.z - at.z) }; farmImplJoin('plough'); const j = { ...farmImplState.join, ran: farmImplState.join.at() }, left = Boolean(F.implAt.plough); farmImplState.join = null;
    F.hitch = { vid: 't', impl: 'plough' }; m.position.x = spot.x; m.position.z = spot.z; m.rotation.y = h - Math.PI / 2; farmImplSetDown('plough'); const clean = !F.implAt.plough; F.hitch = null; delete farmImplMeshes.plough;
    return { goal: Math.hypot(goal.x - spot.x, goal.z - spot.z), off: [at.x - spot.x, at.z - spot.z, manWrap(at.h - h)], turn: Math.abs(manWrap(straight.h - at.h)), join: [j.x - spot.x, j.z - spot.z], ran: j.ran, left, clean };`);
  assert.equal(r.goal, 0); [1.5, -2, 0.2].forEach((q, i) => assert.ok(Math.abs(r.off[i] - q) < 0.002, JSON.stringify(r)));
  assert.ok(r.ran >= 0 && r.ran < 1000, 'its own stopwatch'); assert.ok(r.turn < 1e-6); assert.ok(Math.abs(r.join[0] - 1.5) < 0.002 && Math.abs(r.join[1] + 2) < 0.002); assert.equal(r.left, false); assert.equal(r.clean, true);
});
// (the drill lay across the only way out of the apron, and the big tractor did not get out with the disc or the plough, BUG-308)
it('where the tools lie leaves the way out between the farmhouse and the fuel tank free, as wide as the disc', async () => {
  const r = await J(`${FARM} const at = k => { const p = farmImplParkSpot(k), l = farmLocalOf(p.x, p.z); return [l.xm, l.dm]; };
    return { drill: at('drill'), sprayer: at('sprayer'), out: FARM_RUN_OUT, faces: ['drill', 'disc', 'plough', 'sprayer'].map(k => Math.sin(farmImplFacing(k))) };`);
  // (as drawn, metres round the spot: drill 4.3 either side, its tail 6.3 north; the sprayer reaches 0.5 before its spot and 15.5 behind it)
  const mid = r.out.disc[0][0], half = 3.8;
  assert.ok(r.drill[0] - 4.3 > mid + half + 0.5, JSON.stringify(r)); assert.ok(r.drill[1] + 6.3 < 30.5, 'clear of the fuel tank');
  assert.ok(r.sprayer[0] + 0.5 < 30 && r.sprayer[1] + 1.6 < 8.7, 'south of the lane'); assert.ok(r.sprayer[1] - 1.6 > 4.3, 'clear of the ditch');
  assert.deepEqual(r.out.plough, r.out.disc); assert.ok(Math.abs(r.faces[0]) < 1e-9); assert.deepEqual(r.faces.slice(1), [1, 1, 1]);
});
