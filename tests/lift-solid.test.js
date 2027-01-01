'use strict';
// js/liftsolid.js (BUG-233): the forklift, the cranes and what he pushes against the faces that are drawn. The game's own files, real
// three.js shapes: how deep a body is in a thing, what a drive's gate and a crane's gate stop at, what the planner sees.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
function world() {
  let now = 0;
  const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => now }, document: { hidden: false }, setTimeout, clearTimeout, Date });
  ctx.window = ctx;
  vm.runInContext(`var scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { vehicles: [], botPos: { x: 0, z: 0 }, targetPos: { x: 0, z: 0 }, botRotY: 0, speechBubble: '' }, vehicleMeshes = {}, worldObstacles = [], obstacleVersion = 0;
    var keloSim = {}, keloMotion = { heading: 0, speed: 0 }, pushHeld = null, pushRoute = null, FORKLIFT_RE = /fork ?lift/i, flSliceAt = 0, FL_SLICE_MS = 5, indoors = true;
    scene.add(keloGroup); function keloFloorAt() { return 0; } function keloEveryFrame() {} function getIslandGroundHeight() { return 0; } function drvNote() {} function renderAllUI() {} async function flBreath() {}
    function workshopAreaAt() { return indoors ? 'hangar' : null; } function obstacleProbe() { return { d: 99 }; }
    var MUSEUM_HATCH_LOCAL = { x: 0, z: 0 }, keloAnim = { yaw: NaN }, dampTo = a => a, keloDrillToolGroup = null, keloWeldTorchGroup = null;`, ctx);
  vm.runInContext(['rayfast.js', 'basements.js', 'solid.js', 'vehiclesolid.js', 'liftsolid.js'].map(JS).join('\n') + '\nthis.solid = solid; this.lsHeld = lsHeld;', ctx);
  const box = (w, h, d, x, y, z, parent = ctx.scene, name = '') => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial()); m.position.set(x, y, z); m.name = name; parent.add(m); return m; };
  const look = () => { ctx.scene.updateMatrixWorld(true); for (let i = 0; i < 2; i++) while (!ctx.solidScanFrame(1e9)); ctx.solid.frames += 1000; };
  const run = js => vm.runInContext(js, ctx);
  // a truck 3 long, 1.6 wide, 0.2 to 2 high, its nose on +x, a load 0.8 before it on its forks
  const truck = (x, z) => {
    const g = new THREE.Group(); box(3, 1.8, 1.6, 0, 1.1, 0, g); const load = new THREE.Group(); g.add(load); g.userData.load = load; g.position.set(x, 0, z); ctx.scene.add(g);
    const v = { id: 'fl', name: 'An electric forklift', kind: 'forklift' }; ctx.state.vehicles.push(v); ctx.vehicleMeshes.fl = g; return { v, g, load };
  };
  return { ctx, box, look, run, truck, tick: ms => { now += ms; } };
}
const body = (o = {}) => [{ x: 0, z: 0, ux: 1, uz: 0, hl: 1, hw: 0.5, y0: 0.2, y1: 1.5, ...o }];

test('how deep a body is in a drawn thing, to the face; beside, under and over it nothing', () => {
  const w = world(); w.box(0.4, 1, 0.4, 1, 0.8, 0, undefined, 'post'); w.look();
  const deep = b => { w.ctx._b = b; return w.run('lsInDrawn([keloGroup], 0)(_b)'); };
  const D = deep(body()); assert.ok(D.max > 0.1 && D.max < 0.25, String(D.max)); assert.equal(D.by.o.name, 'post');
  assert.equal(deep(body({ x: -0.25 })).max, 0, 'ends 5 cm before it');
  assert.equal(deep(body({ z: 0.75 })).max, 0, 'beside it');
  assert.equal(deep(body({ y0: 1.4, y1: 2 })).max, 0, 'over it');
  assert.ok(deep(body({ ux: Math.SQRT1_2, uz: Math.SQRT1_2, x: 0.3, z: -0.4 })).max > 0, 'turned, its side is in it');
});
test('the faces it keeps from one picture to the next say the same as all of them asked anew', () => {
  const w = world(); let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, things = [];
  for (let i = 0; i < 60; i++) { const m = w.box(0.1 + rnd(), 0.1 + rnd() * 2, 0.1 + rnd(), rnd() * 14 - 2, rnd() * 2.5, rnd() * 6 - 3, undefined, 'thing ' + i); m.rotation.y = rnd() * 3; things.push(m); }
  w.look(); w.run('var memo = lsMemo(), kept = lsInDrawn([], 0, memo), anew = lsInDrawn([], 0)');
  let into = 0, rooms = 0, room = null;
  for (let k = 0; k < 400; k++) {
    // (it drives and turns, its load goes up; now and then a thing is moved, hidden, shown, taken away)
    const x = k * 0.025, a = Math.sin(k / 40), at = (d, o) => ({ x: x + Math.cos(a) * d, z: Math.sin(a) * d, ux: Math.cos(a), uz: Math.sin(a), hl: 0.4, hw: 0.5, y0: 0.05, y1: 1.4, ...o });
    if (k % 7 === 3) { const m = things[Math.floor(rnd() * 60)]; if (k % 3 === 0) m.visible = !m.visible; else m.position.x += 0.3; w.ctx.scene.updateMatrixWorld(true); }
    if (k === 200) w.ctx.scene.remove(things[4]);
    if (k % 30 === 0) w.look();
    w.ctx._b = [at(0), at(0.8), at(1.4, { y0: 0.3 + k / 400, y1: 1.6 + k / 400, hw: 0.7 })];
    const [p, q] = w.run('[kept(_b), lsInDrawn([], 0)(_b)]');
    assert.equal(p.max, q.max, `picture ${k}`); if (q.max) into++; if (w.ctx.memo.room !== room) { room = w.ctx.memo.room; rooms++; }
  }
  assert.ok(into > 40 && into < 400, `${into} times in something`); assert.ok(rooms < 14, `${rooms} rooms looked up`);
});
test('a kerb stops it indoors and not outdoors', () => {
  const w = world(); w.box(0.4, 0.24, 4, 1, 0.12, 0); w.look(); w.ctx._b = body({ y0: 0.05 });
  assert.ok(w.run('lsInDrawn([], 0)(_b)').max > 0); w.run('indoors = false'); assert.equal(w.run('lsInDrawn([], 0)(_b)').max, 0);
});
test('its body is measured finely, with its load, and anew when that is another', async () => {
  const w = world(), T = w.truck(0, 0); await w.run('lsMeasure(vehicleMeshes.fl)'); w.ctx.scene.updateMatrixWorld(true);
  const far = () => Math.max(...w.run('lsBoxes(vehicleMeshes.fl)').map(b => b.x + b.hl)), high = () => Math.max(...w.run('lsBoxes(vehicleMeshes.fl)').map(b => b.y1));
  assert.ok(Math.abs(far() - 1.5) < 1e-6); assert.ok(Math.abs(high() - 2) < 1e-6);
  w.box(1.2, 3, 1.2, 2.3, 1.8, 0, T.load); await w.run('lsMeasure(vehicleMeshes.fl)');
  assert.ok(Math.abs(far() - 2.9) < 1e-6); assert.ok(Math.abs(high() - 3.3) < 1e-6);
  T.g.rotation.y = Math.PI / 2; assert.ok(Math.min(...w.run('lsBoxes(vehicleMeshes.fl)').map(b => b.z - b.hl)) < -2.89, 'turned, it reaches the other way');
});
test("a drive's gate: it stands before a thing, says for how long and by what, and goes on when that is gone", async () => {
  const w = world(), T = w.truck(0, 0), wall = w.box(0.2, 3, 4, 3, 1.5, 0, undefined, 'wall'); w.look(); await w.run('lsMeasure(vehicleMeshes.fl)'); w.ctx.G = w.run("lsGate(state.vehicles[0], vehicleMeshes.fl, null)");
  const step = x => { w.ctx.G.before(); const was = T.g.position.x; T.g.position.x = x; const no = w.ctx.G.blocked(); if (no) T.g.position.x = was; w.tick(100); return !no; };
  let x = 0; while (step(x + 0.05) && x < 5) x += 0.05;
  assert.ok(x > 1.3 && x < 1.5, `stood at ${x}, its nose at ${x + 1.5}, the wall's face at 2.9`);
  assert.equal(w.ctx.G.hit.by.o.name, 'wall'); assert.equal(w.ctx.G.over(), false);
  for (let i = 0; i < 60; i++) step(x + 0.05); assert.equal(w.ctx.G.over(), true, 'after 5 s it is planned round');
  w.ctx.scene.remove(wall); w.look(); assert.ok(step(x + 0.05)); assert.equal(w.ctx.G.stuck, 0);
});
test('a gate that has slid open since the last look round is not in its way', () => {
  const w = world(), g = w.box(0.1, 1, 4, 1, 1, 0, undefined, 'lift gate'); w.look(); w.ctx._b = body();
  assert.ok(w.run('lsInDrawn([], 0)(_b)').max > 0); g.position.y = 6; w.ctx.scene.updateMatrixWorld(true);
  assert.equal(w.run('lsInDrawn([], 0)(_b)').max, 0);
});
test('what was taken out of the world a moment ago is in nobody\'s way', () => {
  const w = world(), m = w.box(0.4, 1, 0.4, 1, 0.8, 0), p = new THREE.Group(); p.userData.isPallet = true; w.ctx.scene.add(p); w.box(1, 0.2, 1, 5, 0.1, 0, p); w.look(); w.ctx._b = body();
  assert.ok(w.run('lsInDrawn([], 0)(_b)').max > 0); assert.equal(w.run('lsPallets()').length, 1);
  w.ctx.scene.remove(m, p); assert.equal(w.run('lsInDrawn([], 0)(_b)').max, 0); assert.equal(w.run('lsPallets()').length, 0);
});
test('a crane stands while its load would go into a thing, and the work never hangs on it', () => {
  const w = world(), root = new THREE.Group(), arm = new THREE.Group(), trolley = new THREE.Group(), hook = new THREE.Group(); root.name = 'crane'; root.add(arm); arm.add(trolley); trolley.add(hook); w.ctx.scene.add(root);
  w.box(4, 0.2, 0.2, 2, 5, 0, arm); trolley.position.x = 3; w.box(1, 1, 1, 0, 1.5, 0, hook); w.box(1, 3, 1, 0, 1.5, -3, undefined, 'cupboard'); w.look();
  w.ctx.rig = { root, arm, trolley, hook }; w.ctx.G = w.run('lsArmGate(rig, 0)');
  const turn = a => { w.ctx.G.before(); const was = arm.rotation.y; arm.rotation.y = a; const no = w.ctx.G.blocked(); if (no) arm.rotation.y = was; w.tick(100); return !no; };
  let a = 0; while (a < 1.5 && turn(a + 0.02)) a += 0.02;
  assert.ok(a > 0.9 && a < 1.4, `stood at ${a}`); assert.equal(w.ctx.lsHeld.n, 1); assert.match(w.ctx.lsHeld.log[0], /cupboard/);
  let n = 0; while (!turn(a + 0.02) && n < 100) n++; assert.ok(n >= 49 && n < 60, `went on after ${n / 10} s`);
});
test('what he pushes is taken back with him, and he may turn away', () => {
  const w = world(), K = w.ctx.keloGroup, group = new THREE.Group(), tilt = new THREE.Group(); group.add(tilt); w.ctx.scene.add(group); w.box(0.8, 1.4, 0.8, 0, 1, 0, tilt); w.box(3, 2, 0.2, 0, 1, 4, undefined, 'fence'); w.look();
  w.ctx.pushHeld = { key: 'handtruck', group, tilt, ry: 0 };
  const go = (z, h = 0) => { K.position.set(0, 0, z); K.rotation.y = h; w.ctx.state.botPos = { x: 0, z }; const no = w.run('lsCartFrame()'); const p = K.position.z; group.position.set(Math.sin(K.rotation.y) * 1.2, 0, p + Math.cos(K.rotation.y) * 1.2); group.rotation.y = w.ctx.pushHeld.ry = K.rotation.y; w.ctx.scene.updateMatrixWorld(true); w.tick(16); return !no; };
  let z = 0; for (let i = 0; i < 200 && go(z + 0.02); i++) z += 0.02;
  assert.ok(z + 1.6 > 3.8 && z + 1.6 < 3.95, `its front at ${z + 1.6}, the fence at 3.9`); assert.ok(Math.abs(w.ctx.state.botPos.z - z) < 1e-9);
  assert.ok(go(z - 0.05), 'back from it');
});

test('the gloves he has on are not in the way of what he pushes; the fence behind them still is (BUG-805)', () => {
  const far = at => {
    const w = world(), K = w.ctx.keloGroup, group = new THREE.Group(), tilt = new THREE.Group(), glove = new THREE.Group(); group.add(tilt); w.ctx.scene.add(group); w.box(0.8, 1.4, 0.8, 0, 1, 0, tilt); w.box(3, 2, 0.2, 0, 1, 4, undefined, 'fence');
    glove.name = 'leatherGlove left'; w.ctx.scene.add(glove); w.box(0.2, 0.2, 0.2, 0, 1, 2, glove, 'hide'); w.ctx.wgMore = [{ left: { group: glove, at }, right: null }]; w.look();
    w.ctx.pushHeld = { key: 'barrow', group, tilt, ry: 0 };
    const go = z => { K.position.set(0, 0, z); w.ctx.state.botPos = { x: 0, z }; const no = w.run('lsCartFrame()'); group.position.set(0, 0, K.position.z + 1.2); w.ctx.scene.updateMatrixWorld(true); w.tick(16); return !no; };
    let z = 0; for (let i = 0; i < 200 && go(z + 0.02); i++) z += 0.02; return z + 1.6;
  };
  const on = far('on'), lying = far('cart'); assert.ok(on > 3.8 && on < 3.95, `its front at ${on}, the fence at 3.9`); assert.ok(lying < 2, `a pair that lies there is a thing: stopped at ${lying}`);
});

test('held for long it may brush a thing, and is never let through one (BUG-805)', () => {
  const w = world(), K = w.ctx.keloGroup, group = new THREE.Group(), tilt = new THREE.Group(); group.add(tilt); w.ctx.scene.add(group); w.box(0.8, 1.4, 0.8, 0, 1, 0, tilt); w.box(3, 2, 0.6, 0, 1, 4.2, undefined, 'railway'); w.look();
  w.ctx.pushHeld = { key: 'roller', group, tilt, ry: 0 };
  const go = z => { K.position.set(0, 0, z); w.ctx.state.botPos = { x: 0, z }; const no = w.run('lsCartFrame()'); group.position.set(0, 0, K.position.z + 1.2); w.ctx.scene.updateMatrixWorld(true); w.tick(100); return !no; };
  let z = 0, most = 0; for (let i = 0; i < 600; i++) { if (go(z + 0.02)) z += 0.02; most = Math.max(most, z + 1.6 - 3.9); }
  assert.ok(most < 0.12, `a minute against it: ${most.toFixed(2)} in it`); assert.ok(go(z - 0.05), 'and back from it he may');
});

test('by a hair at a time it does not creep into a thing either (BUG-805)', () => {
  const w = world(), K = w.ctx.keloGroup, group = new THREE.Group(), tilt = new THREE.Group(); group.add(tilt); w.ctx.scene.add(group); w.box(0.8, 1.4, 0.8, 0, 1, 0, tilt); w.box(3, 2, 2, 0, 1, 4.9, undefined, 'platform'); w.look();
  w.ctx.pushHeld = { key: 'roller', group, tilt, ry: 0 };
  let z = 0; for (let i = 0; i < 1500; i++) { K.position.set(0, 0, z + 0.003); w.ctx.state.botPos = { x: 0, z: z + 0.003 }; if (!w.run('lsCartFrame()')) z += 0.003; group.position.set(0, 0, K.position.z + 1.2); w.ctx.scene.updateMatrixWorld(true); w.tick(2); }
  assert.ok(z + 1.6 > 3.8 && z + 1.6 - 3.9 < 0.1, `${(z + 1.6 - 3.9).toFixed(3)} in it`);
});

// --- In the whole bundle ---
const { loadBundle } = require('./bundle-sandbox');
test('what is in the way is said in plain words, by its name and without numbers', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => {
    const S = WORKSHOP_SITE, M = workshopMachinesOn(1)[0], c = machineCircles(M)[0]; state.workshop = { ...(state.workshop || {}), pallets: [{ what: 'glass batch', x: S.x + 1, z: S.z + 2 }] };
    const o = { name: 'test crate', parent: null }, hit = { name: 'something', at: [S.x + 40, S.z + 40], by: { o } };
    return { machine: [lsPlainWhy('to the stack: at the end: a wall or a machine at (' + c.x.toFixed(1) + ', ' + c.z.toFixed(1) + ')'), M.short || M.name], pallet: lsPlainWhy('to parking bay 1: what stands on its pallet at (1.0, 2.0)'), named: lsPlainWhy('backing off it: the parts pallet at (3.0, 4.0)'),
      wide: lsPlainWhy('to the stack: no way through wide enough for the forklift to drive and turn'), road: lsPlainWhy('on the haul road: a wall or building at (900.0, 900.0)'), plain: lsPlainWhy('they are all in use'), none: lsPlainWhy(undefined), drawn: lsWhat(hit), vehicle: lsWhat({ name: 'A pickup truck' }) };
  })())`));
  assert.ok(r.machine[0].toLowerCase().includes(r.machine[1].toLowerCase()) && / is in the way to the stack$/.test(r.machine[0]), r.machine.join(' | '));
  assert.equal(r.pallet, 'the pallet of glass batch is in the way to parking bay 1'); assert.equal(r.named, 'the parts pallet is in the way while backing off it');
  assert.equal(r.wide, 'no way through wide enough for the forklift to drive and turn to the stack'); assert.equal(r.road, 'the wall is in the way on the haul road');
  assert.equal(r.plain, 'they are all in use'); assert.equal(r.none, ''); assert.equal(r.drawn, 'the test crate'); assert.equal(r.vehicle, 'the pickup truck');
  assert.ok(!/\d\.\d/.test(JSON.stringify([r.machine[0], r.pallet, r.named, r.road])));
});
test("a roll-up door is a doorway to what drives; its curtain counts only as far down as it hangs", () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => {
    const g = new THREE.Group(), curtain = { userData: { wsDrop: 4.88 }, parent: null }, leaf = { userData: {}, parent: null };
    const roll = wsDoorAdd({ name: 't roll', kind: 'roll', host: g, part: curtain, along: 'x', c: 0, p: 0, out: 1, w: 4, h: 4.9, top: 4.9 }), man = wsDoorAdd({ name: 't man', kind: 'man', host: g, part: leaf, along: 'x', c: 0, p: 0, out: 1, w: 1.6, h: 3.4 });
    const rec = { o: curtain, b: [-2, 0.02, 0, 2, 4.9, 0.05], m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] };
    const shut = vsLowEdge(rec); curtain.userData.wsDrop = 0.3; const up = vsLowEdge(rec);
    return { roll: [vsDoorway({ o: curtain }), solidDoor(curtain)], man: [vsDoorway({ o: leaf }), solidDoor(leaf)], shut, up, other: vsLowEdge({ o: leaf, b: [0, 1, 0, 1, 2, 1], m: rec.m }) };
  })())`));
  assert.deepEqual(r.roll, [true, true]); assert.deepEqual(r.man, [false, true], 'a man-door stays a wall to a vehicle');
  assert.ok(r.shut < 0.05, String(r.shut)); assert.ok(Math.abs(r.up - 4.6) < 1e-6, String(r.up)); assert.equal(r.other, 1);
});
test('a pallet he had to leave on the way is fetched first, to a place of its own', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => {
    wsGroup = wsGroup || new THREE.Group(); flHangarFree = () => free; flHangarRecord = () => null; var free = true;
    scene = scene || { add() {} }; const S = WORKSHOP_SITE, o = { position: { x: 0, z: 0 }, parent: scene, userData: {} }, rec = { what: 'glass batch', x: S.x - 10.7, z: S.z - 10.5, ry: Math.PI, at: 1, store: true, left: true };
    o.position.x = rec.x; o.position.z = rec.z; forkliftPlacedPallets.unshift(o); state.workshop = { rack: [null, { what: 'maple lumber', at: 1 }], pallets: [rec] };
    const pick = () => { const n = flStoreNext(); return n && { what: n.what, i: n.i, to: n.to.key, x: n.from.x, ry: n.from.ry, dy: n.from.dy, mine: n.obj === o }; };
    const hangar = pick(); free = false; const rack = pick(); state.workshop.rack[0] = { what: 'machine parts', at: 2 }; const none = pick(); return { hangar, rack, none };
  })())`));
  assert.deepEqual({ ...r.hangar, x: +r.hangar.x.toFixed(3) }, { what: 'glass batch', i: -1, to: 'hangar', x: -10.7, ry: Math.PI, dy: 0, mine: true });
  assert.equal(r.rack.to, 'rack0'); assert.equal(r.rack.i, 0); assert.ok(!r.none || !r.none.mine, 'no room: it stays');
});
test('a heavy part for the crane stands clear of the welder\'s cart, within the crane\'s reach', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => {
    const was = weldCrane; weldCrane = weldCrane || { pose: {} };
    const at = w => { const G = weldStageAt(w, 1.26, 0.11), P = weldCranePoseAt(weldLocal(G.x, 0.11, G.front - 0.63), WELD_SLING_H * 1.6); return { x: G.x, front: G.front, west: G.x - w / 2, east: G.x + w / 2, reach: Boolean(P) }; };
    const out = { mid: at(1.22), small: at(0.4), wide: at(3.6), S: WELD_STAGE, stand: WELD_CRANE_SPOTS.stage.z }; weldCrane = was; return out;
  })())`));
  assert.ok(r.mid.west >= r.S.cart - 1e-9 && r.mid.east <= r.S.pillar && r.mid.reach, JSON.stringify(r.mid)); assert.ok(r.stand - r.mid.front >= 0.3, 'he has room before it');
  assert.equal(r.small.x, r.S.x); assert.equal(r.wide.x, r.S.x);
});
