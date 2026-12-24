'use strict';
// Chores round his house and the town (js/chores.js; Jeremiah, 2026-12-21): the tools at their real size, the
// shelter he can push them through, strips that keep off the buildings and the road, grass that grows back
// over days, and state that survives a reload. Measured from the shipped models and the whole game bundle.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');

const ROOT = path.resolve(__dirname, '..');
const U = 1.6;
const { run } = loadBundle();

function glb(file) {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/buildings', file));
  const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const bounds = nodes => {
    const min = [9e9, 9e9, 9e9], max = [-9e9, -9e9, -9e9];
    const walk = i => {
      const n = json.nodes[i];
      if (n.mesh !== undefined) json.meshes[n.mesh].primitives.forEach(p => {
        const a = json.accessors[p.attributes.POSITION], t = n.translation || [0, 0, 0];
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k] + t[k]); max[k] = Math.max(max[k], a.max[k] + t[k]); }
      });
      (n.children || []).forEach(walk);
    };
    nodes.forEach(walk);
    return { min, max, size: [0, 1, 2].map(k => max[k] - min[k]) };
  };
  const part = name => bounds([json.nodes.findIndex(n => n.name === name)]);
  return { all: bounds(json.scenes[0].nodes), part };
}
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(3)} against ${b}`);

test('the mower is the real EGO 21 in one: width, wheels, blade, its wheels on the ground', () => {
  const g = glb('chore-mower.glb');
  near(g.all.size[0], 0.610, 0.01, 'width (24.0 in)');
  near(g.part('wheels_rear').size[1], 9 * 0.0254, 0.01, 'rear wheel (9 in)');
  near(g.part('wheels_front').size[1], 7 * 0.0254, 0.01, 'front wheel (7 in)');
  near(g.part('wheels_rear').min[1], 0, 0.005, 'rear wheels on the ground');
  near(g.part('wheels_front').min[1], 0, 0.005, 'front wheels on the ground');
  near(run('CHORE_CUT_W') / U, 0.533, 0.001, 'cut (21 in)');
  assert.ok(g.part('battery').size[1] > 0.1, 'the battery is a part of its own');
});

test('the snow blower is the real EGO SNT2110: 45 x 22 x 35 in', () => {
  const g = glb('chore-snowblower.glb');
  near(g.all.max[2], 45 * 0.0254, 0.03, 'length');
  near(g.all.size[0], 22 * 0.0254, 0.01, 'width');
  near(g.all.max[1], 35 * 0.0254, 0.02, 'height');
  near(g.part('auger').size[1], 8.5 * 0.0254, 0.03, 'auger (8.5 in)');
});

test('his hands\' places in the code are on the models\' own bars', () => {
  for (const [key, file] of [['mower', 'chore-mower.glb'], ['blower', 'chore-snowblower.glb']]) {
    const T = JSON.parse(run(`JSON.stringify(CHORE_TOOLS.${key})`)), b = glb(file).part('body');
    assert.equal(T.file, file);
    near(b.max[1], T.gripY, 0.03, key + ' bar height');
    assert.ok(b.min[2] <= 0 && b.min[2] > -0.05, key + ': the bar is at its origin');
    assert.ok(T.gripX * 2 < b.size[0]);
  }
});

test('he fits through the shelter behind each machine, with the other one parked', () => {
  const S = JSON.parse(run('JSON.stringify(CHORE_SHELTER)')), bay = JSON.parse(run('JSON.stringify(CHORE_BAY)'));
  const F = JSON.parse(run('JSON.stringify(BUILDING_FOOTPRINTS)')), R = run('KELO_RADIUS');
  const boxes = F['chore-shelter.glb'].map(b => [S.x + b[0] * U, S.x + b[2] * U]);
  for (const [k, other] of [['mower', 'blower'], ['blower', 'mower']]) {
    const x = bay[k];
    boxes.forEach(([a, b]) => assert.ok(x + R < a || x - R > b, `${k} bay: a wall at ${a}..${b}`));
    const f = F[other === 'mower' ? 'chore-mower.glb' : 'chore-snowblower.glb'], hw = Math.max(...f.map(b => Math.max(-b[0], b[2]))) * U;
    assert.ok(Math.abs(bay[other] - x) - hw > R, `${k} bay: the parked ${other}`);
  }
  // and the shelter keeps clear of the Storehouse
  const sh = JSON.parse(run('JSON.stringify(STOREHOUSE)'));
  assert.ok(Math.max(...boxes.map(b => b[1])) < sh.x - sh.w / 2);
});

test('every strip keeps the blade off the buildings and the bypass, and the next one overlaps it', () => {
  const L = JSON.parse(run('JSON.stringify(CHORE_LAWNS)')), hw = run('CHORE_CUT_W') / 2;
  const F = JSON.parse(run('JSON.stringify(BUILDING_FOOTPRINTS)')), at = JSON.parse(run('JSON.stringify({ "house.glb": HOUSE, "museum.glb": MAP_LAYOUT.museum, "storehouse.glb": STOREHOUSE, "chore-shelter.glb": CHORE_SHELTER })'));
  const walls = Object.keys(at).flatMap(f => F[f].map(b => [at[f].x + b[0] * U, at[f].z + b[1] * U, at[f].x + b[2] * U, at[f].z + b[3] * U]));
  L.forEach(l => l.across.forEach((c, i) => {
    const a = Math.min(l.from, l.to), b = Math.max(l.from, l.to);
    const s = l.along === 'x' ? [a, c - hw, b, c + hw] : [c - hw, a, c + hw, b];
    walls.forEach(w => assert.ok(s[2] < w[0] || s[0] > w[2] || s[3] < w[1] || s[1] > w[3], `${l.id} ${i} meets ${w}`));
    assert.ok(s[1] > -28 + 2.8, `${l.id} ${i} is on the bypass`);
    if (i) assert.ok(Math.abs(c - l.across[i - 1]) < 2 * hw, 'a gap between strips');
  }));
});

test('mown grass is short, and grows back over days, not in winter', () => {
  run('state.chores = {}; choreStripList().forEach(s => { s.at = -1e9; });');
  assert.equal(run('choreTuftHeight(-2, -22.5, 0.4)'), 0.4);
  run('ensureCalendar(); state.calendar.startDayOfYear = 200; state.calendar.epoch = Date.now() - 12 * WORLD_DAY_MS;');
  assert.equal(run('worldNow().season'), 'Summer');
  const g = d => run(`choreGrownSince(Date.now() - ${d} * WORLD_DAY_MS)`);
  assert.ok(g(0.01) < 0.01);
  near(g(5), 0.5, 0.01, 'five days');
  assert.equal(g(11), 1);
  run('state.chores = { lawn: { "back:2": [Date.now(), -29, 8, 0] } }; choreStripList().forEach(s => { s.at = -1e9; });');
  assert.ok(run('choreTuftHeight(-2, -22.5, 0.4)') < 0.11, 'cut');
  assert.equal(run('choreTuftHeight(-2, -21.7, 0.4)'), 0.4, 'the next strip is not');
  run('state.calendar.startDayOfYear = 0;');
  assert.equal(run('worldNow().season'), 'Winter');
  assert.equal(g(8), 0);
});

test('the chores\' state is in the initial state, so the loader keeps it, and a broken save heals', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/agent.js'), 'utf8');
  const init = src.slice(src.indexOf('const state = {') >= 0 ? src.indexOf('const state = {') : src.indexOf('let state = {'), src.indexOf('const TRANSIENT_STATE_KEYS'));
  assert.ok(/"chores": \{/.test(init));
  assert.deepEqual(JSON.parse(run('state.chores = "x"; JSON.stringify(Object.keys(choreState()).sort())')), ['counts', 'last', 'lawn', 'tools']);
});

test('a yard machine stands in the shelter, not on a Storehouse shelf; the farm\'s mower-conditioner is none of these', () => {
  assert.equal(run('keptInChoreShelter("An electric lawn mower")'), true);
  assert.equal(run('keptInChoreShelter("An electric snow blower")'), true);
  assert.equal(run('keptInChoreShelter("A 3.2 m disc mower-conditioner")'), false);
  assert.equal(run('state.toolInventory = ["An electric lawn mower", "A hammer"]; storeShelfOwned().map(i => i.name).join()'), 'A hammer');
});

test('without a mower he asks for one through the Post Office, once, and says he has none', async () => {
  run('state.toolInventory = []; state.requestsToUser = []; state.chores = {}; state.calendar.startDayOfYear = 200; renderAllUI = () => {}; savePersistentBrainState = () => {}; isRaining = () => false; keloIsFree = () => true; state.isBusy = state.isPracticing = state.isSleeping = false;');
  const r = JSON.parse(await run('mowTheLawn().then(r => JSON.stringify(r))'));
  assert.deepEqual(r, { ok: false, reason: 'no mower' });
  await run('mowTheLawn()');
  assert.equal(run('state.requestsToUser.filter(r => /lawn mower/.test(r.requestedGear)).length'), 1);
  assert.match(run('state.speechBubble'), /don't have/);
  assert.equal(run('state.isBusy'), false);
});

test('his arms do not cross: each hand takes the grip on its own shoulder\'s side', () => {
  // (the arm the body calls "left" is built at x = -1 side)
  assert.match(fs.readFileSync(path.join(ROOT, 'js/kelo-body.js'), 'utf8'), /const L = buildArm\(-1\), R = buildArm\(1\);\s*keloLeftArm = L\.shoulder/);
  const h = JSON.parse(run(`(() => { const h = choreGrips({ tool: CHORE_TOOLS.mower, group: { updateMatrixWorld() {}, localToWorld: v => v } }); return JSON.stringify([h.l.x, h.r.x]); })()`));
  assert.ok(h[0] < 0 && h[1] > 0, JSON.stringify(h));
});

test('a chore holds him to its end: not free, and the busy watchdog leaves his flags alone while he sits and reads', () => {
  // (live, 2026-12-22: 45 s on the couch and the watchdog cleared isBusy; a walk to a new place then took him off
  // down the street with the book in his hands)
  const free = loadBundle().run(`(() => { const was = [state.isBusy, choreRunning]; state.isBusy = false; choreRunning = null; const a = keloIsFree();
    choreRunning = 'read'; const b = keloIsFree(); [state.isBusy, choreRunning] = was; return JSON.stringify([a, b]); })()`);
  assert.equal(free, '[true,false]');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js/agent.js'), 'utf8');
  const job = src.slice(src.indexOf('const realJob ='), src.indexOf('busy watchdog cleared stale'));
  assert.match(job, /choreRunning/);
});

test('a new mower and blower wait clear of the ferry pier, every road and yard bay, doors and each other, with room for him behind the bar', () => {
  const [mower, blower, ...stands] = JSON.parse(run('JSON.stringify([chorePostPose("mower"), chorePostPose("blower"), ...["mower", "blower"].flatMap(k => [choreHoldSpot(chorePostPose(k), 1.5), choreHoldSpot(chorePostPose(k))])])'));
  // (as drawn, measured in the game, from its bar, facing west: ahead, behind, half its width)
  const box = (M, [ahead, back, half]) => [M.x - ahead, M.x + back, M.z - half, M.z + half], boxes = [box(mower, [2.73, 0.03, 0.49]), box(blower, [1.83, 0.03, 0.45])];
  assert.equal(mower.ry, -Math.PI / 2); assert.equal(blower.ry, -Math.PI / 2);
  const off = (b, p) => Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[1]), Math.max(b[2] - p.z, 0, p.z - b[3]));
  for (const p of stands) for (const b of boxes) assert.ok(off(b, p) > 0.3 || p.x > b[1], `at ${p.x}, ${p.z} he is in no machine`);
  for (const p of stands.slice(2)) assert.ok(off(boxes[0], p) > 0.3, 'behind the blower he is clear of the mower');
  // the pier's foot, once it is built, drawn and solid on Medium and High only (js/longterm-world.js)
  const src = fs.readFileSync(path.join(ROOT, 'js/longterm-world.js'), 'utf8'), pierZ = Number(src.match(/fpZ = ([\d.]+) \+ fpLen/)[1]);
  assert.ok(pierZ - 6.72 > 1.6, 'and he gets through between the pier and the Post Office\'s step, 6.72: a metre was too narrow, he stood at its door');
  const truck = JSON.parse(run('JSON.stringify(farmPostOfficeSpot())')), slots = JSON.parse(run('JSON.stringify(YARD_SLOTS)'));
  for (const b of boxes) {
    assert.ok(b[3] < pierZ - 1, 'clear of the pier');
    // the farm truck: 20 ft of box and its cab, from its place before the door eastward
    assert.ok(b[3] < truck.z - 4 && slots.every(([x, z]) => off(b, { x, z }) > 5), 'clear of the farm truck and the yard bays');
    for (let x = b[0]; x <= b[1]; x += 0.2) for (let z = b[2]; z <= b[3]; z += 0.2) assert.ok(run(`(r => !r || Boolean(r.walkOnly) || r.kind === 'path')(keloRoadAt(${x}, ${z}))`), `no vehicle drives at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(off(b, JSON.parse(run('JSON.stringify(TOWN_LOCATIONS.storehouse)'))) > 1.5, 'clear of the Storehouse\'s door');
  }
});
