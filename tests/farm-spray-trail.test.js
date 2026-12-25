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
