// Spraying the orchard (BUG-582): the sprayer on its drawbar goes on a planned way as it was looked at, and a way is as near something as where he stands only as he leaves it.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'farm.js'), 'utf8');
const cut = (name, end = '\n    }') => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); assert.ok(i >= 0, name); return src.slice(i, src.indexOf(end, i) + end.length); };
const base = () => ({ Math, FARM_TRAIL: { axle: 3.2, swing: 1.25, ease: 1.5 }, manWrap: a => Math.atan2(Math.sin(a), Math.cos(a)), farmImplState: { trail: true }, state: { farm: { hitch: { vid: 'v1' } } }, manState: { traj: null } });

test('backing on a planned way the sprayer has the heading it was planned with, however it stood a hair off before', () => {
  const ctx = base(); vm.createContext(ctx); vm.runInContext(cut('farmTrailPlanned') + cut('farmTrailYaw'), ctx);
  const T = [{ x: 0, z: 0, h: 0, l: 0 }, { x: 0, z: -0.35, h: 0, l: -0.1 }, { x: 0, z: -0.7, h: 0, l: -0.3 }]; T.trail = true;
  ctx.manState = { traj: T, i: 1, s: 0.175, rider: 'v1' };
  const m = { rotation: { y: 0.2 - Math.PI / 2 }, userData: { trailAt: { x: 0, z: -0.5 } } };   // (drawn: folded the other way)
  assert.ok(Math.abs(ctx.farmTrailYaw(m, 0, { x: 0, z: -0.525 }) + 0.2) < 1e-6);
  T.trail = false; assert.equal(ctx.farmTrailPlanned(0.2), null, 'no plan of the sprayer: it is pulled and pushed as before');
  T.trail = true; ctx.manState.rider = 'v2'; assert.equal(ctx.farmTrailPlanned(0.2), null, "nor on another machine's way");
});

test('a turn into an alley that ends short or crooked is tried again, three times at most', async () => {
  const run = async ends => { const ctx = base(); let n = 0; Object.assign(ctx.state, { riding: 'v1', botPos: { x: 0, z: 0 }, botRotY: 0 }); Object.assign(ctx, { drvRiding: () => ({}), farmApproachOnce: async () => { const e = ends[Math.min(n++, ends.length - 1)]; ctx.state.botPos = { x: e[0], z: 0 }; ctx.state.botRotY = e[1]; return true; } });
    vm.createContext(ctx); vm.runInContext(cut('farmApproachStrip'), ctx); return [await ctx.farmApproachStrip({ id: 'v1' }, { x: 0, z: 0 }, 1), n]; };
  assert.deepEqual(await run([[0, Math.PI / 2]]), [true, 1]);
  assert.deepEqual(await run([[1.34, Math.PI / 2], [0.2, Math.PI / 2]]), [true, 2], 'short of it');
  assert.deepEqual(await run([[0, 0.7], [0, Math.PI / 2]]), [true, 2], 'crooked');
  assert.deepEqual(await run([[3, 0]]), [false, 3]);
});

test('south of the rows on the east side he stands clear of the pump house, and only as he leaves may he be near things', () => {
  const O = vm.runInNewContext(src.match(/const FARM_ORCHARD = (\{[^\n]*?\});/)[1].replace(/^/, '(') + ')');
  assert.ok(O.byPump + 1.2 / 1.6 + 0.5 < 38.2, 'the tractor and half a metre beside the wall at 38.2 m');
  const f = cut('farmPathClear'); assert.match(f, /leaving\(pose\) \? tnow : 0/); assert.match(f, /leaving\(pose\) \? pnow : 0/);
});

test('from alley to alley he rolls straight out of the mouth, turns in one curve ahead and rolls straight in', async () => {
  const js = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), fn = (s, name) => { const i = s.search(new RegExp('(async )?function ' + name + '\\(')); return s.slice(i, s.indexOf('\n    }', i) + 6); };
  const shunt = js('farmshunt.js'), ctx = { Math, Object, Array, Promise, setTimeout, performance, FARM_AIR: 0.08, FARM_SHUNT: { ms: 8 }, manWrap: a => Math.atan2(Math.sin(a), Math.cos(a)), farmStandStill: async () => true, state: { riding: 'v1', botPos: { x: 0, z: 0 }, botRotY: Math.PI / 2 }, farmPathClear: null };
  vm.createContext(ctx); vm.runInContext(fn(js('manoeuvre.js'), 'drvLineUpPath') + shunt.match(/const FARM_ROLL = [^\n]*/)[0] + fn(shunt, 'farmRollTurn'), ctx);
  const goal = { x: 0, z: 11.2 }, airs = [], mouth = 1;   // (the rows end at x 1: no turning before it)
  const clear = (me, way, air) => { airs.push(air); return air === 0.08 && way.every(q => q.x > mouth || Math.abs(Math.cos(q.h)) < 1e-6); };
  const way = await ctx.farmRollTurn({ turnR: 4.13 }, goal, -Math.PI / 2, clear), end = way[way.length - 1];
  assert.ok(way.loop && way.every(q => !q.rev), 'ahead all the way');
  assert.ok(Math.hypot(end.x - goal.x, end.z - goal.z) < 0.06 && Math.abs(Math.sin(end.h) + 1) < 1e-6, 'to the alley, facing along it');
  for (let i = 1; i < way.length; i++) assert.ok(Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z) < 0.36, 'no jump at ' + i);
  assert.equal(airs[0], undefined, 'with a hand of air first'); assert.ok(airs.includes(0.08), 'then with less');
  assert.equal(await ctx.farmRollTurn({ turnR: 4.13 }, goal, -Math.PI / 2, () => false), false);
});
