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
  const go = (z, place) => { Object.assign(ctx.indoorTrip, { active: true, site: null, pos: { x: 0, y: 0, z: -3 }, path: null, lastT: null }); ctx.keloGroup.position.set(0, 0, -3); ctx.tripWalk([{ x: 0, y: 0, z, ...(place ? { place } : {}) }]).then(() => { R.end = 'there'; }, e => { R.end = e.solid ? 'given up' : String(e); }); };
  const run = async secs => { for (let i = 0; i < secs * 30 && !R.end; i++) { now += 1000 / 30; ctx.updateIndoorTrip(now / 1000); ctx.solidFrame(); if (i % 15 === 0) await flush(); } await flush(); };
  return { ctx, add, look, go, run, R };
}
test('a) something in his way with room beside it: round it and there', async () => {
  const w = world(); w.add(2, 2, 0.4, 0, 0); w.look(); w.go(3); await w.run(40); assert.equal(w.R.end, 'there'); assert.ok(w.ctx.indoorTrip.pos.z > 2.9);
});
test('c) shut from side to side for 20 s: he waits beside it, his card says that he waits, and goes on the moment it is gone', async () => {
  const w = world(), wall = w.add(60, 3, 0.3, 0, 0); w.look(); w.go(3); await w.run(20);
  assert.equal(w.R.end, null); assert.ok(w.ctx.indoorTrip.pos.z < -0.4, 'on his side of it'); assert.equal(w.ctx.state.moodTitle, 'Waiting: the way is shut');
  w.ctx.scene.remove(wall); await w.run(12);   // (he sees by himself that it is gone)
  assert.equal(w.R.end, 'there'); w.ctx.wayFrame(); assert.equal(w.ctx.state.moodTitle, 'Fetching the plank');
});
test('d) shut for two minutes the walk is still his; only past WAY.LONG_MS is its caller told, and it never went through', async () => {
  const w = world(); w.add(60, 3, 0.3, 0, 0); w.look(); w.go(3); await w.run(120); assert.equal(w.R.end, null); await w.run(w.ctx.WAY.LONG_MS / 1000); assert.equal(w.R.end, 'given up'); assert.ok(w.ctx.indoorTrip.pos.z < -0.4);
});
function ways() { let now = 0; const ctx = vm.createContext({ console, Math, performance: { now: () => now }, state: { moodTitle: 'Taking the vase up', botPos: { x: 0, z: 0 } }, tripPause: async ms => { now += ms; } }); ctx.window = ctx; vm.runInContext(JS('findaway.js') + '\nthis.other = () => wayOther;', ctx); return ctx; }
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
  assert.deepEqual(s, [null, { x: -30, z: 20 }, true, 'Waiting: the way is shut', true]);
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
test('BUG-771: the next job from there is behind the same shut way: he sees it in seconds and lets it go, the first one stays kept; one he can get to he does, and with the way open he goes back to the first', async () => {
  const run = outside(), end = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 0)); };   // (the ring is round him now, not round the garden)
  run(`Object.assign(state, { botPos: { x: -30, z: 20 }, targetPos: { x: -30, z: 20 }, isBusy: false, activityCooldowns: {} }); delete state.wayKept; var took = {}, did = [], go = (key, x, z) => tryActivity(key, () => { did.push(key); state.isBusy = true; state.walkBlocked = null; state.targetPos = { x, z }; const t0 = T; return new Promise(r => { stepOn(400); took[key] = (T - t0) / 1000; const there = Math.hypot(state.botPos.x - x, state.botPos.z - z) < 0.4; state.isBusy = false; r(there); }); });`);
  await run(`go('garden', -30, 34)`); await end(); assert.equal(run('state.wayKept.key'), 'garden'); assert.ok(run('took.garden') > 290, 'five minutes for the first');
  await run(`go('mail', -12, 20)`); await end(); assert.ok(run('took.mail') < 30, `${run('took.mail')} s for one behind the same way`); assert.equal(run('state.wayKept.key'), 'garden', 'the first stays the one he goes back to'); assert.ok(run('Math.hypot(state.botPos.x + 30, state.botPos.z - 20) < 4'), 'and he went through nothing');
  await run(`go('chore', -28.5, 20)`); await end(); assert.ok(run('Math.hypot(state.botPos.x + 28.5, state.botPos.z - 20) < 0.4'), 'one he can get to is done');
  assert.equal(run('wayKeptGo(Date.now() + 60000)'), false); run('worldObstacles = []; obstacleVersion++;'); assert.equal(run('wayKeptGo(Date.now() + 120000)'), true); await end(); assert.equal(run('did.join()'), 'garden,mail,chore,garden'); assert.ok(run('Math.hypot(state.botPos.x + 30, state.botPos.z - 34) < 0.4'), 'and it is done');
});
test('a place beside the kept one is behind the same shut way from its far side too: seconds, not another five minutes; one far off, or one he is only stuck before, is not', () => {
  const held = (to, why = 'no-path') => outside()(`(() => { state.wayKept = { key: 'garden', from: { x: -30, z: 20 }, to: { x: -30, z: 34 } }; state.botPos = { x: -30, z: 48 }; state.targetPos = ${JSON.stringify(to)}; const t0 = T; while (wayHold('${why}', T) && T - t0 < 600000) T += 1000; return [(T - t0) / 1000, state.wayKept.key]; })()`);
  const [s, key] = held({ x: -31, z: 35 }); assert.ok(s < 20, `${s} s`); assert.equal(key, 'garden');
  assert.ok(held({ x: -10, z: 35 })[0] > 290); assert.ok(held({ x: -31, z: 35 }, 'stuck')[0] > 290);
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
test('his look at a wall is a short one when there is another way, a thing that moved a moment ago or a door is waited for', async () => {
  const told = async arm => { const w = world(), wall = w.add(60, 3, 0.3, 0, 0); w.look(); if (arm) arm(w, wall); vm.runInContext('wayOther = 1', w.ctx); w.go(3); let at = 0, held = 0; for (; !w.R.end && at < 60; at += 0.25) { await w.run(0.25); if (w.ctx.indoorTrip.pos && w.ctx.indoorTrip.pos.z > -0.6) held += 0.25; } assert.equal(w.R.end, 'given up'); return held; };
  const still = await told(), door = await told((w, wall) => { wall.userData.solidDoor = true; }), stirred = await told((w, wall) => { w.ctx.solid.recs.get(wall).list.forEach(r => { r.moved = 990; }); }), car = await told((w, wall) => { wall.userData.solidMover = true; });
  assert.ok(still >= 2 && still <= 4.5, `a wall ${still} s`); for (const s of [door, stirred, car]) assert.ok(s >= 8.5, `may go: ${s} s`);
});
test('the card: waiting for what, another way only when it is another, and the job\'s own words as soon as he goes on', () => {
  const run = outside(); run(`wayOut.card = ''; state.moodTitle = 'Walking to the pier'; wayCard(wayOut, 'wait', { x: 0, z: 0 })`); assert.equal(run('state.moodTitle'), 'Waiting: the way to the pier is shut');
  run('wayCardFrame(wayOut)'); assert.match(run('state.moodTitle'), /^Waiting/); run('state.botPos.x += 1; wayCardFrame(wayOut)'); assert.equal(run('state.moodTitle'), 'Walking to the pier');
  run(`state.moodTitle = 'In Pacific Surf Co.'; wayCard(wayOut, 'wait', null, { key: 'la-station', name: 'LA Station' })`); assert.equal(run('state.moodTitle'), 'Waiting: the way to Pacific Surf Co. is shut'); run('wayCardOff(wayOut)');
  run(`wayCard(wayOut, 'other')`); assert.equal(run('state.moodTitle'), 'In Pacific Surf Co.: taking another way'); run('wayCardOff(wayOut)');
  run(`state.moodTitle = 'Oiling the lathe'; wayCard(wayOut, 'wait', { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z })`); assert.equal(run('state.moodTitle'), 'Waiting: the way to the Workshop is shut'); run('wayCardOff(wayOut)');
  run(`wayCard(wayOut, 'wait', null, { key: 'north-building', name: 'North building' })`); assert.equal(run('state.moodTitle'), 'Waiting: the way inside the north building is shut');
});
test('d) a job begun without tryActivity is kept too, and comes first after the game was closed: with what it was given, his own thing by its place in his state', async () => {
  const run = outside(); run(`var got = []; delete state.wayKept; state.belongings = [{ id: 'b7', name: 'kite' }]; wayJob = null; keloHolds.clear();
    var body = async (...a) => { got.push(a); return true; }; var hung = keloHeldRun('digAt', () => new Promise(() => {})); hung(3, 4, 'Digging', state.belongings[0]); wayKeep({ x: -30, z: 20 });`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(state.wayKept.run)')), { name: 'digAt', args: [{ v: 3 }, { v: 4 }, { v: 'Digging' }, { in: 'belongings', by: 'id', is: 'b7' }] });
  run(`Object.assign(state, JSON.parse(JSON.stringify({ wayKept: state.wayKept, belongings: state.belongings }))); wayKept.fn = null; keloHolds.clear(); digAt = body; state.activityCooldowns = { 'job:digAt': Date.now() + 1e5 }; worldObstacles = []; obstacleVersion++;`);
  assert.equal(run('wayKeptGo(Date.now() + 60000)'), true); assert.equal(run('got.length'), 1); assert.equal(run('got[0][3] === state.belongings[0] && got[0][0] === 3'), true); assert.equal(run('state.wayKept'), null);
});
test('d) a task of his agenda (farm, quarry, roads) goes on as that task, also after the game was closed; one that is gone is let go', () => {
  const run = outside(); run(`var ran = 0; agendaKindTest = 1; AGENDA_KINDS.waytest = { resume: t => { ran++; return true; } }; var t = agendaAdd ? agendaAdd({ kind: 'waytest', title: 'Hay' }) : null;`);
  run(`agendaWorking = t.id; wayJob = null; keloHolds.clear(); wayKeep(null); agendaWorking = null; wayKept.fn = null; t.status = 'waiting';`); assert.equal(run('state.wayKept.task === t.id'), true);
  assert.equal(run('wayKeptGo(Date.now() + 60000)'), true); assert.equal(run('ran'), 1);
  run(`state.wayKept = { key: 'task', to: null, task: 'gone', run: { name: 'eval', args: [] } }`); assert.equal(run('wayKeptGo(Date.now() + 120000)'), false); assert.equal(run('state.wayKept'), null);
});
test('a chore\'s time stands still while the way is shut', async () => {
  const run = outside(); run(`var D = 1e12; Date.now = () => D; var on = 40; keloSeeingTo = () => on > 0; setTimeout = f => { D += 10000; on--; if (on < 0) state.botPos = { x: -30, z: 20 }; Promise.resolve().then(f); return 0; }; var r = choreGo(-30, 20);`); assert.equal(await run('r'), true);
});
test('the small assembly bay\'s sawhorses and cart are known to his way inside: and the straight way from the door to the stairs is clear of them', () => {
  const run = outside(); const C = JSON.parse(run(`JSON.stringify(wsObstacles(1).filter(c => c.station === 'smallAssembly'))`));
  for (const [x, z] of [[-5.9, 2.7], [-6.4, 3.7], [-5.4, 3.7], [-4.65, 2.8]]) assert.ok(C.some(c => Math.hypot(c.x - x, c.z - z) <= c.r + 0.01), `${x},${z}`);
  const a = [-4.05, 3.54], b = JSON.parse(run('JSON.stringify([wsStairEntry(1).x, wsStairEntry(1).z])')); for (let t = 0; t <= 1; t += 0.02) for (const c of C) assert.ok(Math.hypot(a[0] + (b[0] - a[0]) * t - c.x, a[1] + (b[1] - a[1]) * t - c.z) > c.r + 0.3, `${t}`);
});
test('no way inside the Workshop leads in under the lowest flight of its stairs, and their foot stays open', () => {
  const run = outside(); const C = JSON.parse(run('JSON.stringify(wsObstacles(1).filter(c => c.stair))')), foot = JSON.parse(run('JSON.stringify(wsStairEntry(1))'));
  for (const z of [4.4, 5, 6]) assert.ok(C.some(c => Math.hypot(c.x + 7.35, c.z - z) < c.r), `under it at ${z}`);
  assert.ok(C.every(c => Math.hypot(c.x - foot.x, c.z - foot.z) > c.r + 0.3), 'the foot of the stairs');
});
test('sent to a spot that itself lies in a thing that stays, he is there once he stands beside it; one that may go is waited for', async () => {
  const at = async (d, arm, place = true, other = 0) => { const w = world(), box = w.add(4, 1, d, 0, 0); if (arm) arm(box); w.look(); vm.runInContext('wayOther = ' + other, w.ctx); w.go(0, place); await w.run(20); return [w.R.end, w.ctx.indoorTrip.pos.z]; };   // (a table: the spot is its middle)
  const [end, z] = await at(0.8); assert.equal(end, 'there'); assert.ok(z < -0.68 && z > -0.8, `${z}`);
  assert.equal((await at(0.8, b => { b.userData.solidMover = true; }))[0], null);
  assert.notEqual((await at(0.8, null, false))[0], 'there', 'a point on a stair is not reached from before the wall on it'); assert.equal((await at(0.8, null, true, 1))[0], 'given up', 'while there is another way he is told, and takes it');
});
test('touching the edge of a loose piece on a table he is let out of that piece, never of the table with it', async () => {
  const w = world(), T = w.ctx.THREE, g = new T.Group(), M = () => new T.MeshStandardMaterial(), top = new T.Mesh(new T.BoxGeometry(60, 0.3, 4), M()), clamp = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.3), M());
  top.position.set(0, 0.9, 0); clamp.position.set(5, 0.9, -2.1); g.add(top, clamp); w.ctx.scene.add(g); w.look(); w.go(3); w.ctx.indoorTrip.pos.z = -4; w.ctx.keloGroup.position.z = -4; await w.run(15);   // (held at the table's edge)
  assert.ok(Math.abs(w.ctx.indoorTrip.pos.z + 2.3) < 0.1, `held at ${w.ctx.indoorTrip.pos.z}`);
  clamp.position.set(w.ctx.indoorTrip.pos.x, 0.9, -2.1); w.look(); w.ctx.solid.recs.get(clamp).list.forEach(r => { r.moved = r.hand = -1e9; }); await w.run(40);   // (it lies there before him, long enough to be a thing like any other)
  assert.notEqual(w.R.end, 'there'); assert.ok(w.ctx.indoorTrip.pos.z < -2.2, `at ${w.ctx.indoorTrip.pos.z}`);
});
test('a spot that lies deep in a thing that stays is given up after a short while, and a job kept three times over is let go', async () => {
  const w = world(); w.add(4, 1, 2.4, 0, 0); w.look(); w.go(0); await w.run(40); assert.equal(w.R.end, 'given up'); assert.ok(w.ctx.indoorTrip.pos.z < -1.4);
  const run = outside(); run(`wayJob = { key: 'garden', fn: () => true, at: 0 }`); assert.deepEqual(JSON.parse(run('JSON.stringify([1, 2, 3, 4].map(() => { state.wayKept = null; return wayKeep(null); }))')), [true, true, true, false]);
});
test('a thing he could not bring to the Storehouse because the way stayed shut is not on its shelf: it stays on his list; with the way free it goes there as ever', async () => {
  const go = async kept => { const run = outside(); run(`Object.assign(state, { isBusy: false, isPracticing: false, isBuilding: false, wayKept: null, unstoredItems: ['A kite'], belongings: [{ name: 'A kite', category: 'toy' }] }); storehouseHasPutAway = () => true; jobLaidFind = () => null; syncStoreCopies = () => []; storehouseSlotFor = () => null; setCarriedObject = () => {}; buildItemModel3D = () => ({ userData: {} }); renderStorehouseShelves3D = () => {}; var shelf = []; storePlaceNewCopy = n => { shelf.push(n); }; goIndoors = async (site, jobs) => { ${kept ? 'state.wayKept = { key: "putaway", at: Date.now() };' : ''} finishSkippedJobs(jobs); return false; }; var r = putAwayItems();`); return [await run('r'), JSON.parse(run('JSON.stringify([shelf, state.unstoredItems])'))]; };
  assert.deepEqual(await go(true), [false, [[], ['A kite']]]); assert.deepEqual((await go(false))[1][0], ['A kite']);
});
test('BUG-684: nearer to a machine than his body is thick and no way from there: he walks out from it first, never deeper into it, and on from the first spot a way is found from', () => {
  const { ctx, add, look } = world(); add(4, 2, 2, 0, 0); add(0.2, 2, 3, 2.6, 0); look();   // (the machine, and a strut that shuts his gap on the far side)
  ctx.indoorTrip.active = false; ctx.state.riding = null;
  vm.runInContext('var currentPathPartial = true, walkSqueezeTo = null, asked = []; function findPath(p, to) { const y = 0, d = solidRoom(solidAround(p.x, p.z, y, 1), p.x, p.z, y, 1).d; asked.push(d); currentPathPartial = d < 0.36; return [{ x: to.x, z: to.z }]; }', ctx);
  const from = { x: 0, z: 1.13 }, to = { x: 0, z: -9 }, room = p => vm.runInContext(`solidRoom(solidAround(${p.x}, ${p.z}, 0, 1), ${p.x}, ${p.z}, 0, 1).d`, ctx);
  assert.ok(room(from) < 0.2); const way = ctx.wayStepOut(from, to);
  assert.ok(way && way.length >= 2, 'a way out'); assert.ok(room(way[way.length - 2]) >= 0.355); assert.deepEqual({ ...way[way.length - 1] }, to); assert.equal(vm.runInContext('currentPathPartial', ctx), false);
  let a = from, least = room(from); for (const b of way.slice(0, -1)) { for (let k = 1; k <= 20; k++) { const p = { x: a.x + (b.x - a.x) * k / 20, z: a.z + (b.z - a.z) * k / 20 }, d = room(p); assert.ok(d >= Math.min(0.3, least) - 0.01, `deeper: ${d}`); least = Math.max(least, d); } a = b; }
  assert.equal(ctx.wayStepOut({ x: 0, z: 2.5 }, to), null, 'with room round him it is not his affair');
  vm.runInContext('findPath = (p, to) => { currentPathPartial = true; return []; }', ctx); assert.equal(ctx.wayStepOut(from, to), null); assert.equal(vm.runInContext('currentPathPartial', ctx), true);
});
test('BUG-684: where the planner wants more room than his body has, he goes the way the look over the ground found, to the first free spot the planner knows a way from', () => {
  const run = outside(), r = JSON.parse(run(`(() => { const to = { x: 30, z: 0 }, from = { x: 0, z: 0 }, asked = []; solid.pass = 9; walkGoalFor = t => t; segmentClear = () => false; footLakeDepth = () => -9; pathSoon = (k, f) => { currentPathPartial = false; const r = f(); return { r, partial: currentPathPartial }; }; obstacleSignature = () => 'a'; obstacleSquares = () => () => [{}]; obstacleProbe = (o, x) => ({ d: x >= 5 && x < 6 ? 0 : 9 }); findPath = (p, q) => { asked.push(p.x); currentPathPartial = p.x < 5; return [{ x: q.x, z: q.z }]; };
    const look = ask => { const s = wayBodyStop(from, to, ask); let k = 0; for (let x = 0; x < 19; x += 0.25) { let g; while ((g = s({ x, z: 0 })) === 2); k = x; if (g) return [g, k]; } return [0, k]; };
    walkSqueezeTo = null; const hit = look(false); wayBody({ way: [{ x: 3, z: 1 }, { x: hit[1], z: 0 }] }); const B = wayOut.body; const far = wayBodyGo({ x: 3, z: 0 }, to);
    state.botPos = { ...from }; currentPath = [{ x: 9, z: 9 }]; currentPathPartial = false; wayBodyTake(B, to); const way = currentPath, sq = { ...walkSqueezeTo }, keeps = wayBodyKeeps('30.00,0.00,a'), again = wayBodyGo(from, to);
    currentPath = []; if (walkSqueezeTo && walkSqueezeTo.body && !currentPath.includes(walkSqueezeTo)) walkSqueezeTo = null;
    findPath = () => { currentPathPartial = true; return []; }; const n0 = asked.length, no = look(true); wayBody(null); return JSON.stringify({ hit, far, way, sq, keeps, again, no, none: wayOut.body, asked: n0 }); })()`));
  assert.deepEqual(r.hit, [1, 6], 'not in among the circles, though a way leads on from there'); assert.equal(r.far, null, 'only from where the look began'); assert.deepEqual(r.way[0], { x: 3, z: 1 }); assert.deepEqual(r.way[1], { x: 6, z: 0, body: true }); assert.deepEqual(r.way[2], { x: 30, z: 0 });
  assert.equal(r.sq.body, true); assert.equal(r.keeps, true, 'also where the planner thought it had a way (BUG-736)'); assert.equal(r.again, null); assert.equal(r.none, null); assert.equal(r.no[0], -1); assert.ok(r.asked < 12);
});
test('BUG-736: on a way his body found a plant\'s circles do not push him, and nothing else is let off; without it they do', () => {
  const run = outside(); const r = JSON.parse(run(`(() => { solid.pass = 9; const to = { x: 90, z: 0 }, put = (o, sq) => { walkSqueezeTo = sq; const p = { x: 1, z: 0 }; pushOutOfObstacles(p, to, [o]); return +p.x.toFixed(2); }, B = { x: 5, z: 0, body: true };
    return JSON.stringify([put({ x: 0, z: 0, r: 2, plant: 'asphalt' }, B), put({ x: 0, z: 0, r: 2, plant: 'asphalt' }, null), put({ x: 0, z: 0, r: 2 }, B)]); })()`));
  assert.equal(r[0], 1); assert.ok(r[1] > 2.4 && r[2] >= 2.3, String(r));
});
test('on the way his body found he stays on it while the drawn squares round him change; put elsewhere, sent elsewhere or stopped it is planned anew', () => {
  const run = outside(), r = JSON.parse(run(`(() => { const S = { x: 6, z: 1, body: true }, on = { x: 30, z: 0 }; walkSqueezeTo = S; currentPath = [{ x: 4, z: 1 }, S, on]; currentPathKey = '30.00,0.00,17,a'; const out = [wayBodyKeeps('30.00,0.00,18,b'), wayBodyKeeps('31.00,0.00,18,b')];
    currentPathKey = ''; out.push(wayBodyKeeps('30.00,0.00,18,b')); currentPathKey = '30.00,0.00,17,a'; currentPath = [on]; out.push(wayBodyKeeps('30.00,0.00,18,b')); currentPath = [S, on]; walkSqueezeTo = null; out.push(Boolean(wayBodyKeeps('30.00,0.00,18,b'))); return JSON.stringify(out); })()`));
  assert.deepEqual(r, [true, false, false, false, false]);
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/scene.js'), 'utf8'); assert.match(src, /!moved && key !== currentPathKey[^\n]*wayBodyKeeps\(key\)\) \{ currentPathKey = key; pathWait\.on = false; \}\n\s*if \(key !== currentPathKey \|\| moved \|\| pathWait\.on\)/, 'asked before the way is planned anew');
});

test('BUG-737: counted as there while he waits, no step is taken any more: the wait ends all the same, and so does the one of whoever waits for him', () => {
  const run = outside(); run('solidScanFrame = () => {}; stepOn(40)'); assert.equal(run('wayOut.on && keloSeeingTo()'), true);
  run('arrivalRadius = () => 99; wayFrame()');   // (a thing covers the spot, he stands beside it: js/scene.js keloWalkStep asks nothing any more)
  assert.deepEqual(JSON.parse(run('JSON.stringify([wayOut.on, keloSeeingTo(), state.moodTitle])')), [false, false, 'Watering the beans']);
});
test('BUG-737: a wait that no step looks at is let go too, a little after WAY.LONG_MS; the same walk begun again at once is told at once', () => {
  const run = outside(); run('solidScanFrame = () => {}; stepOn(40); var go = s => { for (let i = 0; i < s; i++) { T += 1000; wayFrame(); } }; go(200)'); assert.equal(run('wayOut.on'), true, 'four minutes: still his');
  run('go(130)'); assert.equal(run('wayOut.on || keloSeeingTo()'), false); assert.equal(run('state.walkBlocked.why'), 'no-path');
  assert.equal(run('state.targetPos = { x: -30, z: 20 }; state.walkBlocked = null; wayHold("no-path", T)'), false);
});
test('BUG-737: to and fro between two shut spots sets the five minutes back three times at the most; really nearer to the place it begins again', () => {
  const run = outside(), mins = run(`(() => { const t0 = T; state.targetPos = { x: -30, z: 20 }; for (let i = 0; i < 200; i++) { state.botPos = { x: -30, z: i % 2 ? 32 : 33 }; if (!wayHold('no-path', T)) return (T - t0) / 60000; T += 70000; } return Infinity; })()`);
  assert.ok(mins > 5 && mins < 12, String(mins));
  const near = outside(); assert.equal(near(`(() => { state.targetPos = { x: -30, z: 20 }; for (let i = 0; i < 8; i++) { state.botPos = { x: -30, z: 50 - 3 * i }; if (!wayHold('no-path', T)) return i; T += 240000; wayOut.last = T; } return 'his'; })()`), 'his');
});
test('BUG-737: a spot shut by something solid, he stands a step from it: there, for a job that only looks; not from farther off, nor for another spot', () => {
  const run = outside(); run(`state.walkBlocked = { x: 5, z: 5, at: Date.now(), why: 'no-path' }; state.botPos = { x: 5, z: 6 };`);
  assert.deepEqual(JSON.parse(run(`JSON.stringify([wayBeside({ x: 5.03, z: 5 }), wayBeside({ x: 5, z: 6.5 }), (state.botPos = { x: 5, z: 6.4 }, wayBeside({ x: 5, z: 5 }))])`)), [true, false, false]);
});
