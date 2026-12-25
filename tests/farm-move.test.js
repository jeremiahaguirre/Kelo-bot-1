'use strict';
// The farms on the mountain come down to the meadow once, while the save loads (BUG-265, js/sitemigrate.js farmToMeadow):
// the same farm metre for metre, nothing lost, everything in a free place, and a move that fails changes nothing.
// Played on the whole bundle in node.
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
// A finished mixed farm up there: three fields (one half sprayed), plots, orchard, herd, stock, machines in their places
const UP = `state.vehicles = []; state.belongings = []; state.concretePours = []; state.tripState = {}; state.speechBubble = ''; state.farm = farmDefaultState(); const F = farmState(), site = FARM_SITE_CANDIDATES.find(s => s.id === 'west'); F.site = { ...site, y: 54.7, surveyedAt: 5 }; F.surveyed = true; F.startedAt = 9;
  Object.assign(F.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 }); Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; });
  farmMakeFields(); F.fields.forEach((f, i) => { f.crop = f.planned || 'corn'; f.soil = 'seeded'; f.g = 0.3 + 0.2 * i; }); F.fields[0].op = { key: 'spray', at: 1, n: 5, done: [1, 1], cur: 2, prog: 0.4, dir: 1 };
  const X = farm2State(); X.startedAt = 9; X.laidOut = true; X.tankL = 300; X.hay.round = 12; X.flock.n = 30; FARM2_LAYOUT.plots.forEach(L => X.plots.push(farmNewField(L.id, L.name, farm2RectWorld(L)))); farm2OrchardField();
  for (let i = 0; i < 4; i++) { const a = farm2NewAnimal('dairy'), p = farmWorld(62 + i * 2, 40 + i); a.x = p.x; a.z = p.z; X.herd.push(a); }
  F.stock.hay_bought = 5000; F.toHaul = { posts: 40 }; F.earnings = 77; X.incoming.push({ kind: 'dairy', qty: 2 });
  const car = (name, x, z, rotY = 0) => { state.belongings.push({ name, category: 'vehicle' }); const v = registerVehicle(name) || state.vehicles[state.vehicles.length - 1]; Object.assign(v, { x, z, rotY }); return v; };
  Object.values(FARM_MACHINES).forEach(M => { const L = parkingSlotsFor(vehicleTypeFor(M.ask), M.ask), b = L[Math.min(L.length, state.vehicles.length + 1) - 1]; car(M.ask, b[0], b[1]); });
  state.botPos = farmWorld(30, 14); state.targetPos = { ...state.botPos }; state.botRotY = 0.5;`;
// Everything of the farm that is no place: counts, stages, stock, money, time
const SAME = `const bare = o => JSON.stringify(o, (k, v) => (['x', 'z', 'x0', 'x1', 'z0', 'z1', 'site', 'dir', 'log'].includes(k) ? undefined : v));`;
const HERE = `const boxes = Object.keys(FARM_BUILDINGS).filter(k => !FARM_BUILDINGS[k].inside && k !== 'shed').map(farmBuildingRect), clash = p => boxes.some(b => Math.abs(p.x - b.x) < b.hw && Math.abs(p.z - b.z) < b.hd);`;

it('the whole farm moves once, the same metre for metre, and loses nothing', () => {
  const r = J(`${UP} ${SAME} const locals = () => ({ fields: F.fields.concat(X.plots, [X.orchardField]).map(f => { const a = farmLocalOf(f.x0, f.z0), b = farmLocalOf(f.x1, f.z1); return [Math.min(a.xm, b.xm), Math.max(a.xm, b.xm), Math.min(a.dm, b.dm), Math.max(a.dm, b.dm)]; }),
      herd: X.herd.map(a => { const l = farmLocalOf(a.x, a.z); return [l.xm, l.dm]; }), cars: state.vehicles.map(v => { const l = farmLocalOf(v.x, v.z); return [l.xm, l.dm]; }) });
    const b0 = bare(F), money = JSON.stringify(state.wallet), l0 = locals(), did = farmMigrateSave(), l1 = locals(), flat = o => Object.values(o).flat(2); let off = 0; flat(l0).forEach((v, i) => { off = Math.max(off, Math.abs(v - flat(l1)[i])); });
    const once = JSON.stringify([state.farm, state.vehicles, state.botPos]), again = farmMigrateSave();
    return { id: F.site.id, y: F.site.y, bare: bare(F) === b0, money: JSON.stringify(state.wallet) === money, off, dir: F.fields[0].op.dir, again, still: JSON.stringify([state.farm, state.vehicles, state.botPos]) === once, he: farmInSite(state.botPos.x, state.botPos.z), said: state.speechBubble, did: Boolean(did), cars: state.vehicles.length };`);
  assert.equal(r.id, 'east'); assert.ok(r.y > 0.3 && r.y < 2, `level ${r.y}`);
  assert.ok(r.did && r.bare && r.money && r.he, JSON.stringify(r));
  assert.ok(r.off < 0.05, `everything at the same metres of the farm (${r.off} m off)`);
  assert.equal(r.dir, -1);
  assert.ok(r.cars >= 4); assert.equal(r.again, null); assert.ok(r.still, 'a second load changes nothing');
  assert.match(r.said, /meadow/);
});

it('he and what stood by a door, on the lane or on the meadow find a free place', () => {
  const r = J(`${UP} ${HERE} const barn = farmBuildingRect('barn'), at = [];
    car('A pickup truck', 420, -90); car('A mountain bike', 236, -250); state.botPos = { x: barn.x + 2, z: barn.z - barn.hd - 1 }; farmMigrateSave();
    const nb = farmBuildingRect('barn'), pick = state.vehicles.find(v => /pickup/.test(v.name)), bike = state.vehicles.find(v => /bike/.test(v.name));
    const box = v => parkRoomBox(parkRoomOf(v.kind, v), v.x, v.z, v.rotY), touch = []; state.vehicles.forEach((a, i) => { if (farmInSite(a.x, a.z) && clash(a)) touch.push(a.name + ' in a building'); state.vehicles.slice(i + 1).forEach(b => { if (farmInSite(a.x, a.z) && vsInto(box(a), box(b), 0) > 0) touch.push(a.name + ' in ' + b.name); }); });
    return { door: state.botPos.z - nb.z - nb.hd, side: state.botPos.x - nb.x, free: !clash(state.botPos), pick: farmInSite(pick.x, pick.z, 4), bike: farmInSite(bike.x, bike.z), touch };`);
  assert.ok(Math.abs(r.door - 1) < 0.01 && Math.abs(r.side + 2) < 0.01 && r.free, `at the same door of the turned barn: ${JSON.stringify(r)}`);
  assert.equal(r.pick, false, 'the pickup left on the meadow is at its own place');
  assert.equal(r.bike, true, 'what stood on the mountain lane stands in the yard');
  assert.deepEqual(r.touch, []);
});

it('a rig stays one: the trailer behind its pickup', () => {
  const r = J(`${UP} const p = farmWorld(40, 12), a = car('A pickup truck', p.x, p.z, 0), t = car('Boat trailer', p.x - 7, p.z, 0); state.tripState = { hitch: { tow: a.id, trailer: t.id }, loads: {} }; farmMigrateSave();
    const dx = a.x - t.x, dz = a.z - t.z; return { d: Math.hypot(dx, dz), ahead: dx * Math.cos(a.rotY) - dz * Math.sin(a.rotY), rot: Math.abs(Math.atan2(Math.sin(a.rotY - t.rotY), Math.cos(a.rotY - t.rotY))), kinds: [a.kind, t.kind], here: farmInSite(a.x, a.z) && farmInSite(t.x, t.z) };`);
  assert.ok(r.here && Math.abs(r.d - 7) < 0.01 && Math.abs(r.ahead - 7) < 0.01 && r.rot < 1e-6, JSON.stringify(r));
});

it('the foundations come along, also when a page was closed between the two writes', () => {
  const r = J(`${UP} F.buildings.bins = { stage: 'curing', prog: 0 }; const pours = () => farmPourRects('bins').map((R, i) => ({ id: 'p' + i, x: R.x - R.w / 2, z: R.z, toX: R.x + R.w / 2, toZ: R.z, w: R.d, stage: 'curing', forBuild: 'farm:bins' })), west = pours();
    state.concretePours = JSON.parse(JSON.stringify(west)); farmMigrateSave(); const want = pours().map(p => [p.x, p.z, p.toX, p.toZ]).sort((a, b) => a[0] - b[0]), off = () => Math.max(...state.concretePours.map(p => [p.x, p.z, p.toX, p.toZ]).sort((a, b) => a[0] - b[0]).flatMap((p, i) => p.map((v, k) => Math.abs(v - want[i][k]))));
    const first = off(); state.concretePours = JSON.parse(JSON.stringify(west)); const r2 = farmMigrateSave(); return { first, second: off(), r2, r3: farmMigrateSave() };`);
  assert.ok(r.first < 0.01 && r.second < 0.01 && r.r2 && r.r3 === null, JSON.stringify(r));
});

it('a move that fails half way keeps the old farm and loses nothing', () => {
  const r = J(`${UP} const all = () => JSON.stringify([state.farm, state.vehicles, state.concretePours, state.botPos, state.targetPos, state.botRotY, state.speechBubble]), was = all(), real = homeBayFor, out = [];
    car('A pickup truck', 420, -90); const was2 = all(), w = console.warn; console.warn = () => {}; homeBayFor = () => { throw new Error('half way'); };
    try { out.push(farmMigrateSave(), all() === was2, state.farm.site.id); } finally { homeBayFor = real; console.warn = w; } out.push(Boolean(farmMigrateSave()), state.farm.site.id); return out;`);
  assert.deepEqual(r, [null, true, 'west', true, 'east']);
});

it('every farm machine has a bay clear of the buildings, and one saved in the old bay in the grain bin stands clear after a load', () => {
  const r = J(`${UP} farmMigrateSave(); const B = Object.keys(FARM_BUILDINGS).filter(k => !FARM_BUILDINGS[k].inside && k !== 'shed').map(k => [k, farmBuildingRect(k)]), into = () => state.vehicles.flatMap(v => B.filter(([, b]) => vsInto(parkRoomBox(parkRoomOf(v.kind, v), v.x, v.z, v.rotY), { x: b.x, z: b.z, ux: 1, uz: 0, hl: b.hw, hw: b.hd }, 0) > 0).map(([k]) => v.name + ' in ' + k));
    const first = into(), c = farmMachineOf('compact'), o = farmOldCompactBay(); Object.assign(c, o); const there = into().length, did = Boolean(farmMigrateSave()); return { first, there, did, after: into(), n: state.vehicles.length, again: farmMigrateSave(), hens: (() => { Object.assign(c, farmWorld(48, 96.2)); farmMigrateSave(); const b = farmWorld(...FARM2_COMPACT_BAY); return Math.hypot(c.x - b.x, c.z - b.z); })() };`);
  assert.deepEqual(r, { first: [], there: 1, did: true, after: [], n: 5, again: null, hens: 0 });
});

it('a farm in the east and a save without a farm are left alone', () => {
  const r = J(`${UP} farmMigrateSave(); const a = JSON.stringify(state.farm), one = farmMigrateSave(), b = JSON.stringify(state.farm); state.farm = farmDefaultState(); return { same: a === b, one, none: farmMigrateSave(), site: state.farm.site };`);
  assert.deepEqual(r, { same: true, one: null, none: null, site: null });
});
