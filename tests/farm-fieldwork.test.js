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

it('the combine unloads along the field road with its auger to the cart, its header clear of the road', async () => {
  const r = await J(`${FARM} return F.fields.map(f => { const { spot, combine, face } = farmUnloadSpots(f); return { nose: [Math.sin(face), Math.cos(face)], left: Math.cos(face) * (spot.x - combine.x), header: Math.abs(spot.x - combine.x) - 7.5, reach: Math.abs(combine.x - spot.x) - 7.58 * FARM_U }; });`);
  r.forEach(q => assert.ok(Math.abs(q.nose[0]) < 1e-6 && q.left > 0 && q.header > 4 && Math.abs(q.reach) < 2, JSON.stringify(q)));
});

it('with a sack in his arms his way keeps off a wall as far as the sack reaches, without one it does not', async () => {
  const r = await J(`worldObstacles = [{ x: 0, z: 0, hw: 5, hd: 1 }]; const need = pathLoadNeed; try { const way = [{ x: -5.6, z: 1.6 }, { x: 5.6, z: 1.6 }, { x: 12, z: 0 }], d = p => obstacleProbe(worldObstacles[0], p.x, p.z).d;
    pathLoadNeed = () => 0; const bare = pathLoadRoom(way, { x: -12, z: 0 }, way[2]).map(d), dir = pathLoadBear(0, 1.6, { x: 5, z: 1.6 }, [1, 0]); pathLoadNeed = () => 1; const full = pathLoadRoom(way, { x: -12, z: 0 }, way[2]), off = pathLoadBear(0, 1.6, { x: 5, z: 1.6 }, [1, 0]);
    return { bare: bare.slice(0, 2), full: full.map(d).slice(0, 2), end: full[2], dir, off }; } finally { pathLoadNeed = need; worldObstacles = []; }`);
  assert.ok(r.bare.every(d => d < 0.9) && r.full.every(d => d > 0.97), JSON.stringify(r)); assert.deepEqual(r.end, { x: 12, z: 0 }); assert.deepEqual(r.dir, [1, 0]); assert.ok(r.off[0] > 0.7 && r.off[1] > 0.2, JSON.stringify(r.off));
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

it('done harrowing one field with another due he goes straight on to it, the harrow stays on; it is put away once, after the last (BUG-563)', async () => {
  const r = await J(`${FARM} const kept = [farmDrive, farmHitch, farmUnhitch, farmPark, farmFuelUp, farmApproachStrip, farmFieldWorkable, farmStripRoom, farmTurnTool, segmentClear, worldNow, farmFastK, savePersistentBrainState, farmSay, farmDiary, renderAllUI, farmRefreshFieldLook], log = [];
    farmSay = () => () => {}; farmDiary = renderAllUI = farmRefreshFieldLook = () => {};
    try { state.vehicles = [{ id: 'tr', name: FARM_MACHINES.tractor.ask, kind: 'tractor', fuel: 99 }]; F.owned.disc = true; F.fields.forEach((f, i) => { f.soil = i < 3 ? 'ploughed' : 'seeded'; f.crop = null; });
      worldNow = () => ({ hour: 10, isNight: false }); farmFastK = () => 1; savePersistentBrainState = () => {}; farmFuelUp = async () => true; farmFieldWorkable = () => ({ ok: true }); farmStripRoom = () => {}; farmTurnTool = () => null; segmentClear = () => true;
      farmHitch = async (v, k) => { if (F.hitch && F.hitch.impl === k) return true; log.push('hitch'); F.hitch = { vid: v.id, impl: k }; state.riding = v.id; return true; }; farmUnhitch = async () => { log.push('unhitch'); F.hitch = null; }; farmPark = async () => { log.push('park'); state.riding = null; return true; };
      farmApproachStrip = async (v, a) => { state.botPos = { ...a }; return true; }; farmDrive = async (v, b) => { state.botPos = { x: b.x, z: b.z }; return true; };
      const r = await farmFieldsInTurn('disc', F.fields[0], f => { log.push(f.id); return farmWorkField(f, 'disc'); });
      const soils = F.fields.slice(0, 3).map(f => f.soil); return { r, soils, log, n: F.fields.length, ids: F.fields.slice(0, 3).map(f => f.id), goOn: farmImplState.goOn, night: (worldNow = () => ({ isNight: true }), F.fields[1].soil = 'ploughed', farmNextSame('disc', F.fields[0])) }; }
    finally { [farmDrive, farmHitch, farmUnhitch, farmPark, farmFuelUp, farmApproachStrip, farmFieldWorkable, farmStripRoom, farmTurnTool, segmentClear, worldNow, farmFastK, savePersistentBrainState, farmSay, farmDiary, renderAllUI, farmRefreshFieldLook] = kept; state.riding = null; }`);
  assert.equal(r.r, true, JSON.stringify(r)); const due = r.n > 2 ? r.ids : r.ids.slice(0, r.n);
  assert.deepEqual(r.log, [due[0], 'hitch', ...due.slice(1), 'unhitch', 'park']); assert.ok(r.soils.every(s => s === 'harrowed')); assert.equal(r.goOn, false); assert.equal(r.night, null);
});

it('of three fields to plough he ploughs one, puts all away, and the next comes two hours of his day later; the task stays (BUG-799)', async () => {
  const r = await J(`${FARM} const kept = [farmFieldWorkable, worldNow, farmFastK, Date.now], log = []; let now = 5e12; try { Date.now = () => now; F.fields.forEach(f => { f.soil = 'stubble'; }); farmFieldWorkable = () => ({ ok: true }); worldNow = () => ({ hour: 10, isNight: false }); farmFastK = () => 1; state.riding = null; F.hitch = null; F.ploughedAt = 0;
      const before = farmPloughRest(); await farmFieldsInTurn('plough', F.fields[0], async f => { log.push(f.id); return true; }); F.ploughedAt = now; const w = farmPloughRest(), h = (w.until - now) / worldHoursMs(1); now += worldHoursMs(1.9); const still = Boolean(farmPloughRest()); now += worldHoursMs(0.2); const free = farmPloughRest(); now -= worldHoursMs(500); return { before, log, type: w.type, h, still, free, clockBack: farmPloughRest() }; } finally { [farmFieldWorkable, worldNow, farmFastK, Date.now] = kept; F.ploughedAt = 0; }`);
  assert.equal(r.before, null); assert.equal(r.log.length, 1); assert.deepEqual([r.type, Math.round(r.h), r.still, r.free, r.clockBack], ['time', 2, true, null, null]);
});

it('from his first step on a farm job has its own card, not the one of what he did before; at the wheel and outside a farm job none is touched (BUG-566)', async () => {
  const r = await J(`${FARM} const kept = [renderAllUI, farmGo], out = []; try { renderAllUI = () => {}; state.riding = null; const say = () => out.push(state.moodTitle);
      state.moodTitle = 'Stored framing kit'; farmBusy = null; farmWayCard('Fetching the tractor', 'x'); say(); farmBusy = 'mixed'; farmGo = async () => { say(); return false; }; await farmBoard({ id: 't', name: 'A row-crop tractor with 180 hp', x: 0, z: 0 }); farmSay('Hitching the plough', 'x'); farmWayCard('Off', 'x'); say();
      state.moodTitle = 'Filling up'; state.riding = 't'; farmWayCard('Off', 'x'); say(); return out; } finally { [renderAllUI, farmGo] = kept; farmBusy = null; state.riding = null; }`);
  assert.deepEqual(r, ['Stored framing kit', 'Fetching the row-crop tractor', 'Hitching the plough', 'Filling up']);
});

it('a field that still wants the work after it was worked is not begun again in the same go: each once, then an end', async () => {
  const r = await J(`${FARM} const kept = [farmFieldWorkable, worldNow, farmFastK], log = []; try { F.fields.forEach(f => { f.soil = 'ploughed'; }); farmFieldWorkable = () => ({ ok: true }); worldNow = () => ({ hour: 10, isNight: false }); farmFastK = () => 1; state.riding = null; F.hitch = null;
      const r = await farmFieldsInTurn('disc', F.fields[0], async f => { log.push(f.id); return log.length < 40; }); return { r, log, n: F.fields.length }; } finally { [farmFieldWorkable, worldNow, farmFastK] = kept; }`);
  assert.equal(r.r, true); assert.equal(r.log.length, r.n); assert.equal(new Set(r.log).size, r.n);
});
