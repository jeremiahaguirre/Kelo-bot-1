// js/findaway.js (BUG-656): blocked on foot he goes on to the same place for the same job: round it, another way, waits, and a kept job. Real shapes, the game's own files.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const { loadBundle } = require('./bundle-sandbox');
const JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), flush = async () => { for (let i = 0; i < 6; i++) await null; };
function world() {
  let now = 0; const ctx = vm.createContext({ THREE: { ...THREE }, console: { ...console, warn() {} }, Math, performance: { now: () => now }, document: { hidden: false }, setTimeout, clearTimeout, Date: class extends Date { static now() { return now; } } }); ctx.window = ctx;
  vm.runInContext(`var scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botPos: { x: 0, z: -3 }, targetPos: { x: 0, z: 0 }, speechBubble: '', moodTitle: 'Fetching the plank' }, worldObstacles = [], obstacleVersion = 0, keloSim = { walking: true };
    scene.add(keloGroup); function keloFloorAt() { return 0; } function keloEveryFrame() {} function obstacleProbe(o, x, z) { return { d: Math.hypot(x - o.x, z - o.z) - o.r }; }
    var MUSEUM_HATCH_LOCAL = { x: 0, z: 0 }, keloAnim = { yaw: NaN }, dampTo = a => a, keloDrillToolGroup = null, keloWeldTorchGroup = null;`, ctx);
  vm.runInContext(['rayfast.js', 'basements.js', 'solid.js', 'findaway.js'].map(JS).join('\n') + '\nObject.assign(this, { solid, SOLID, indoorTrip, WAY });', ctx);
  const add = (w, h, d, x, z) => { const m = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(w, h, d), new ctx.THREE.MeshStandardMaterial()); m.position.set(x, h / 2, z); ctx.scene.add(m); return m; };
  const look = () => { ctx.scene.updateMatrixWorld(true); for (let i = 0; i < 2; i++) while (!ctx.solidScanFrame(1e9)); ctx.solid.frames = 1000; };
  const R = { end: null, least: 9 };
  const go = z => { Object.assign(ctx.indoorTrip, { active: true, site: null, pos: { x: 0, y: 0, z: -3 }, path: null, lastT: null }); ctx.keloGroup.position.set(0, 0, -3); ctx.tripWalk([{ x: 0, y: 0, z }]).then(() => { R.end = 'there'; }, e => { R.end = e.solid ? 'given up' : String(e); }); };
  const run = async secs => { for (let i = 0; i < secs * 30 && !R.end; i++) { now += 1000 / 30; ctx.updateIndoorTrip(now / 1000); ctx.solidFrame(); if (i % 15 === 0) await flush(); } await flush(); };
  return { ctx, add, look, go, run, R };
}
test('a) something in his way with room beside it: round it and there', async () => {
  const w = world(); w.add(2, 2, 0.4, 0, 0); w.look(); w.go(3); await w.run(40); assert.equal(w.R.end, 'there'); assert.ok(w.ctx.indoorTrip.pos.z > 2.9);
});
test('c) shut from side to side for 20 s: he waits beside it, his card says another way, and goes on the moment it is gone', async () => {
  const w = world(), wall = w.add(60, 3, 0.3, 0, 0); w.look(); w.go(3); await w.run(20);
  assert.equal(w.R.end, null); assert.ok(w.ctx.indoorTrip.pos.z < -0.4, 'on his side of it'); assert.equal(w.ctx.state.moodTitle, 'Fetching the plank: taking another way');
  w.ctx.scene.remove(wall); await w.run(12);   // (he sees by himself that it is gone) assert.equal(w.R.end, 'there');
});
test('d) shut for two minutes the walk is still his; only past WAY.LONG_MS is its caller told, and it never went through', async () => {
  const w = world(); w.add(60, 3, 0.3, 0, 0); w.look(); w.go(3); await w.run(120); assert.equal(w.R.end, null); await w.run(w.ctx.WAY.LONG_MS / 1000); assert.equal(w.R.end, 'given up'); assert.ok(w.ctx.indoorTrip.pos.z < -0.4);
});
function ways() { let now = 0; const ctx = vm.createContext({ console, Math, performance: { now: () => now }, state: { moodTitle: 'Taking the vase up' }, tripPause: async ms => { now += ms; } }); ctx.window = ctx; vm.runInContext(JS('findaway.js') + '\nthis.other = () => wayOther;', ctx); return ctx; }
test('b) the stairs shut: the lift, at once; both shut: from the first again until one is free; another error is not taken for a shut way', async () => {
  const c = ways(), did = []; let n = 0;
  const r = await c.wayTry(['stairs', 'lift'], async w => { did.push(w); assert.equal(c.other(), 1); if (n++ < 3) throw c.waySolidError('shut'); return w; });
  assert.equal(r, 'lift'); assert.deepEqual(did, ['stairs', 'lift', 'stairs', 'lift']); assert.equal(c.other(), 0); assert.equal(c.state.moodTitle, 'Taking the vase up');
  await assert.rejects(c.wayTry(['stairs'], async () => { throw new Error('fell'); }), /fell/); assert.equal(c.other(), 0);
});
// Outside, in the whole bundle: a ring of drawn things round where he is going
const RING = Array.from({ length: 60 }, (_, i) => ({ x: -30 + 4 * Math.cos(i * Math.PI / 30), z: 20 + 4 * Math.sin(i * Math.PI / 30), r: 0.3, drawn: true }));
function outside() {
  const { ctx, run } = loadBundle(); ctx.renderAllUI = () => {}; ctx.__ring = JSON.stringify(RING);
  run(`var T = 1e6; performance.now = () => T; worldObstacles = JSON.parse(__ring); obstacleVersion++; Object.assign(state, { riding: null, walkBlocked: null, isBusy: true, isSleeping: false, moodTitle: 'Watering the beans', botPos: { x: -30, z: 32 }, targetPos: { x: -30, z: 20 } }); pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS);
    var stepOn = secs => { const p = state.botPos, dt = 1 / 30; for (let t = 0; t < secs && Math.hypot(p.x - state.targetPos.x, p.z - state.targetPos.z) > 0.3 && !state.walkBlocked; t += dt) { T += dt * 1000; if (wayStands(T)) continue; const [dx, dz] = nextPathDirection(p.x, p.z, state.targetPos, dt); p.x += dx * 3 * dt; p.z += dz * 3 * dt; } };`);
  return run;
}
test('c, d) outside: every way shut he keeps his target and his job, who waits for him waits too, and he goes on by himself when it opens', () => {
  const run = outside(); run('stepOn(120)');
  const s = JSON.parse(run('JSON.stringify([state.walkBlocked, state.targetPos, keloSeeingTo(), state.moodTitle, Math.hypot(state.botPos.x + 30, state.botPos.z - 20) > 4])'));
  assert.deepEqual(s, [null, { x: -30, z: 20 }, true, 'Watering the beans: taking another way', true]);
  run('worldObstacles = worldObstacles.filter((o, i) => i > 6 && i < 54); obstacleVersion++; stepOn(30)');
  assert.ok(run('Math.hypot(state.botPos.x + 30, state.botPos.z - 20)') <= 0.35);
});
test('outside: a stroll nobody waits for, or a place no way leads to at all, ends as near as he gets, as before', () => {
  const run = outside(); run('state.isBusy = false; stepOn(40)'); assert.equal(run('state.walkBlocked && state.walkBlocked.why'), 'no-path');
  const two = outside(); two('worldObstacles.forEach(o => { delete o.drawn; }); stepOn(40)'); assert.equal(two('state.walkBlocked && state.walkBlocked.why'), 'no-path');
});
test('d) shut for minutes: the job is kept, not failed or cooled down, and is the first thing he does once there is a way', async () => {
  const run = outside(); run(`var n = 0; delete state.wayKept; state.activityCooldowns = {}; var job = tryActivity('garden', () => { n++; return n > 1 ? true : new Promise(r => { state.walkBlocked = null; stepOn(400); r(false); }); });`);
  await run('job'); for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(JSON.parse(run(`JSON.stringify([state.wayKept.key, state.wayKept.to, activityCoolingDown('garden')])`)), ['garden', { x: -30, z: 20 }, false]);
  assert.equal(run('wayKeptGo(Date.now() + 60000)'), false, 'still shut'); run('worldObstacles = []; obstacleVersion++;');
  assert.equal(run('wayKeptGo(Date.now() + 120000)'), true); assert.equal(run('n'), 2); assert.equal(run('state.wayKept'), null);
});
test('at the wheel nothing of this comes in: a drive given up ends as before, whatever the reason (Driving, BUG-657)', () => {
  for (const why of ['no-path', 'stuck', 'stuck-at-edge', 'no-room-to-turn', 'no-room-for-the-rig', 'out-of-fuel']) {
    const run = outside(); run(`state.riding = 'v1'; state.ridingMode = 'land'; state.speechBubble = 'driving'; state.activityCooldowns = {}; currentActivityKey = 'haul'; var back = walkGiveUp('${why}');`);
    const r = JSON.parse(run(`JSON.stringify([back === undefined, state.walkBlocked.why, state.walkBlocked.x, state.walkBlocked.z, state.targetPos, currentPath.length, activityCoolingDown('haul'), state.speechBubble, state.moodTitle, wayOut.on, wayStands(T), keloSeeingTo(), Boolean(state.wayKept)])`));
    assert.deepEqual(r, [true, why, -30, 20, { x: -30, z: 32 }, 0, true, 'driving', 'Watering the beans', false, false, false, false]);
  }
  const run = outside(); run('stepOn(40)'); assert.equal(run('keloSeeingTo()'), true); run("state.riding = 'v1'"); assert.equal(run('keloSeeingTo()'), false, 'a wait on foot does not hold up a drive');
});
test('outside, held before a wall in the open: the way out for one shut in on every side is not even asked for', () => {
  const run = outside(); run('var asked = 0; solidShutIn = () => { asked++; }; solidWayOutSteps = function* () { yield; return { way: [] }; }; stepOn(120)'); assert.equal(run('asked'), 0); assert.equal(run('keloSeeingTo()'), true);
  const shut = outside(); shut('var asked = 0; solidShutIn = () => { asked++; }; solidWayOutSteps = function* () { yield; return { inside: [], through: { x: 0, z: 0 }, way: [] }; }; stepOn(60)'); assert.ok(shut('asked') >= 1);
});
test('a wall he stands waiting at, whose shape is only written anew, stays a wall; one that is really another shape is looked at as moved', async () => {
  const w = world(), wall = w.add(60, 3, 0.3, 0, 0); w.look(); w.go(3); await w.run(15);
  wall.geometry = wall.geometry.clone(); w.look(); await w.run(30); assert.equal(w.R.end, null); assert.ok(w.ctx.indoorTrip.pos.z < -0.4, `at ${w.ctx.indoorTrip.pos.z}`);
  const f = w.ctx.solid.frames; wall.geometry = new w.ctx.THREE.BoxGeometry(60, 2, 0.3); w.ctx.scene.updateMatrixWorld(true); while (!w.ctx.solidScanFrame(1e9)); assert.ok(w.ctx.solid.recs.get(wall).moved >= f);
});
