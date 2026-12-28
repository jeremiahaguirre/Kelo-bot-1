'use strict';

// js/blasting.js road clearing: trees on a new road's line are felled one by one by the dozer, never all at once
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  runInCtx(ctx, `
    state.worldEdits = [];
    state.speechBubble = '';
    var RW_LANE_UNITS = 4;
    var baseCleared = 0;
    var RW_STEP_RUN = { clear: async () => { baseCleared++; return true; } };
    var vehicleMeshes = {};
    var log = [];
    var dozer = null;
    var valleyTrees = [
      { id: 't-far', x: 30, z: 0.5, group: { rotation: { x: 0, z: 0 } } },
      { id: 't-near', x: 10, z: -0.5, group: { rotation: { x: 0, z: 0 } } },
      { id: 't-off', x: 20, z: 12, group: { rotation: { x: 0, z: 0 } } },
      { id: 't-house', x: 20, z: 0, hosting: true, group: { rotation: { x: 0, z: 0 } } }
    ];
    function rwEdit() { return { x: 0, z: 0, toX: 40, toZ: 0 }; }
    function rwGearOwned(k) { return k === 'dozer' ? dozer : null; }
    function rwSay() {}
    async function keloTween(ms, fn) { fn(1); }
    async function driveVehicle(v, to) { log.push('drive ' + to.x.toFixed(1)); v.x = to.x; v.z = to.z; return true; }
    async function vehClimbIn(v) { state.botPos = { x: v.x, z: v.z }; }
    async function vehClimbOut(v) { state.botPos = { x: v.x, z: v.z + 2 }; }
    function removeValleyTree(id) { log.push('fell ' + id); valleyTrees.find(t => t.id === id).removed = true; }
    function renderEdit() {}
    function savePersistentBrainState() {}
  `);
  loadScript(ctx, 'js/blasting.js');
  return ctx;
}

describe('blasting: clearing trees on a new road line', () => {
  it('the dozer drives up to each tree in turn before it goes; off-line and treehouse trees stay', async () => {
    const ctx = setup();
    runInCtx(ctx, `dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0 }`);
    const ok = await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blastsRules: BLAST_RULES_V, blasts: [], width: 4 } })`);
    assert.equal(ok, true);
    const r = runInCtx(ctx, `({ log, edits: state.worldEdits.map(e => e.treeId), base: baseCleared })`);
    assert.deepEqual([...r.log], ['drive 6.0', 'fell t-near', 'drive 26.0', 'fell t-far']);
    assert.deepEqual([...r.edits], ['t-near', 't-far']);
    assert.equal(r.base, 1);
  });

  it('without a dozer no tree is removed', async () => {
    const ctx = setup();
    await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blastsRules: BLAST_RULES_V, blasts: [], width: 4 } })`);
    const r = runInCtx(ctx, `({ log, edits: state.worldEdits.length, removed: valleyTrees.filter(t => t.removed).length })`);
    assert.deepEqual([...r.log], []);
    assert.equal(r.edits, 0);
    assert.equal(r.removed, 0);
  });
});

describe('blasting: the dozer at each tree', () => {
  it('he is in the cab while it pushes the tree over, and climbs out after', async () => {
    const ctx = setup();
    runInCtx(ctx, `dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0 }; state.riding = null; var ridingInTween = []; keloTween = async (ms, fn) => { fn(1); ridingInTween.push(state.riding); };`);
    await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blastsRules: BLAST_RULES_V, blasts: [], width: 4 } })`);
    const r = runInCtx(ctx, `({ during: ridingInTween, after: state.riding, rotY: dozer.rotY })`);
    assert.ok(r.during.length > 0);
    assert.ok(r.during.every(x => x === 'dz'), 'riding the dozer during every step of the push');
    assert.equal(r.after, null);
    assert.ok(Math.abs(r.rotY) < 1e-6, 'facing along the road line (+x)');
  });

  it('a tree the dozer cannot reach from either side is felled by hand, not left to stall the road', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0 };
      driveVehicle = async (v, to) => { log.push('drive ' + to.x.toFixed(1)); if (Math.abs(to.x - 6) > 0.01 && Math.abs(to.x - 14) > 0.01) { v.x = to.x; v.z = to.z; } return true; };
      var chopTree = async (x, z) => { log.push('axe ' + x); valleyTrees.find(t => t.x === x && t.z === z).removed = true; return true; };
    `);
    const ok = await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blastsRules: BLAST_RULES_V, blasts: [], width: 4 } })`);
    assert.equal(ok, true);
    const r = runInCtx(ctx, `({ log, edits: state.worldEdits.map(e => e.treeId) })`);
    assert.deepEqual([...r.log], ['drive 6.0', 'drive 14.0', 'axe 10', 'drive 26.0', 'fell t-far']);
    assert.deepEqual([...r.edits], ['t-far']);
  });

  it('a broken-down dozer: the step waits and says why', async () => {
    const ctx = setup();
    runInCtx(ctx, `dozer = { id: 'dz', name: 'A crawler bulldozer', kind: 'dozer', x: -10, z: 0, broken: { why: 'a flat battery' } }`);
    const ok = await runInCtx(ctx, `RW_STEP_RUN.clear({ title: 'Road', data: { blastsChecked: true, blastsRules: BLAST_RULES_V, blasts: [], width: 4 } })`);
    assert.equal(ok, false);
    assert.match(runInCtx(ctx, `state.speechBubble`), /broken down/);
    assert.equal(runInCtx(ctx, `log.length`), 0);
  });
});

describe('blasting: distances (real practice, as far as the map allows)', () => {
  function ground(ctx, fn) {
    runInCtx(ctx, `getAnalyticalGroundHeight = ${fn}; var worldObstacles = []; function pointBlocked() { return false; } function obstacleProbe(o, x, z) { return { d: Math.hypot(o.x - x, o.z - z) }; }`);
  }
  it('the firing point is as far as he can get, up to 150 m, the way he came first', () => {
    const ctx = setup();
    ground(ctx, '() => 1');
    const s = runInCtx(ctx, `blastRetreatSpot({ x: -250, z: -250 }, { x: -150, z: -250 })`);
    assert.equal(s.d, 240);
    assert.ok(Math.abs(s.z - -250) < 1e-6 && s.x > -250, 'straight back the way he came');
  });
  it('with ground only 100 m wide (water beyond), the firing point steps down; under 60 m he does not blast', () => {
    const ctx = setup();
    ground(ctx, '(x, z) => (Math.hypot(x, z + 200) < 160 ? 1 : -5)');
    const s = runInCtx(ctx, `blastRetreatSpot({ x: 0, z: -200 }, { x: 10, z: -200 })`);
    assert.ok(s && s.d <= 160 && s.d >= 96);
    ground(ctx, '(x, z) => (Math.hypot(x, z + 200) < 90 ? 1 : -5)');
    assert.equal(runInCtx(ctx, `blastRetreatSpot({ x: 0, z: -200 }, { x: 10, z: -200 })`), null);
  });
  it('no charge within 50 m of a building; a broken-down machine close by stops it; a working one is moved', async () => {
    const ctx = setup();
    ground(ctx, '() => 1');
    runInCtx(ctx, `worldObstacles.push({ building: true, x: 60, z: -300 });`);
    assert.match(runInCtx(ctx, `blastSafeAt({ x: 0, z: -300 })`), /building/);
    assert.equal(runInCtx(ctx, `blastSafeAt({ x: -40, z: -300 })`), null);
    runInCtx(ctx, `VEHICLE_TYPES = [{ kind: 'dozer', re: /dozer/i, mode: 'land' }]; function vehicleTypeFor(n) { return VEHICLE_TYPES.find(t => t.re.test(n)) || null; }
      state.vehicles = [{ id: 'd', name: 'A bulldozer', kind: 'dozer', x: -60, z: -300 }];`);
    assert.equal(runInCtx(ctx, `blastSafeAt({ x: -40, z: -300 })`), null, 'a machine he can move does not stop it');
    const stuck = await runInCtx(ctx, `blastClearMachines({ x: -40, z: -300 })`);
    assert.equal(stuck, null);
    assert.ok(runInCtx(ctx, `Math.hypot(state.vehicles[0].x + 40, state.vehicles[0].z + 300)`) >= 80);
    runInCtx(ctx, `state.vehicles[0].x = -50; state.vehicles[0].broken = { why: 'a flat battery' };`);
    assert.match(runInCtx(ctx, `blastSafeAt({ x: -40, z: -300 })`), /cannot be moved/);
  });
  it('the Workshop, garage hall, plants and the quarry office and magazine count as buildings; the crusher keeps 20 m', () => {
    const ctx = setup();
    ground(ctx, '() => 1');
    const at = { x: 0, z: -300 };
    for (const tag of ['{ workshop: true, north: true }', '{ plant: "batch" }', '{ quarry: true, part: "office" }', '{ quarry: true, part: "explosives magazine" }']) {
      runInCtx(ctx, `worldObstacles.length = 0; worldObstacles.push(Object.assign(${tag}, { x: 60, z: -300 }))`);
      assert.match(runInCtx(ctx, `blastSafeAt(${JSON.stringify(at)})`), /building/, tag);
    }
    // the crusher: 41.6 units away (the first quarry face) is fine, 25 is not
    runInCtx(ctx, `worldObstacles.length = 0; worldObstacles.push({ quarry: true, part: 'crusher', x: 41.6, z: -300 })`);
    assert.equal(runInCtx(ctx, `blastSafeAt(${JSON.stringify(at)})`), null);
    runInCtx(ctx, `worldObstacles[0].x = 25`);
    assert.match(runInCtx(ctx, `blastSafeAt(${JSON.stringify(at)})`), /crusher/);
    // his home
    runInCtx(ctx, `worldObstacles.length = 0; globalThis.HOUSE = { x: 70, z: -300, w: 8.4, d: 6.3 }`);
    assert.match(runInCtx(ctx, `blastSafeAt(${JSON.stringify(at)})`), /home/);
  });
});

describe('blasting: a road job planned under older rules is planned again (review #8)', () => {
  it('shots still to fire are replaced by today\'s plan; shots already fired stay done; the plan is stamped', async () => {
    const ctx = setup();
    runInCtx(ctx, `blastRouteCheck = () => ({ blasts: [{ x: 20, z: 0 }, { x: 5, z: 0 }] }); rwStock = () => 0;`);
    const r = await runInCtx(ctx, `(async () => {
      const J = { blastsChecked: true, blasts: [{ x: 5, z: 0, done: true }, { x: 12, z: 3 }], width: 4 };
      const ok = await RW_STEP_RUN.clear({ title: 'Road', data: J });
      return { ok, blasts: J.blasts.map(b => [b.x, b.z, Boolean(b.done)]), rules: J.blastsRules, v: BLAST_RULES_V };
    })()`);
    assert.notEqual(r.ok, true, 'no dynamite: it waits');
    assert.deepEqual(JSON.parse(JSON.stringify(r.blasts)), [[5, 0, true], [20, 0, false]]);
    assert.equal(r.rules, r.v);
  });
});

// (LOW-7) the charge never vanishes: carried back when the face can't be reached; left set (flagged) when he can't get back to it
describe('blasting: the charge is always accounted for', () => {
  const rockSetup = () => {
    const ctx = setup();
    runInCtx(ctx, `
      var carried = [], inScene = new Set(), walks = [];
      var scene = { add(m) { inScene.add(m); }, remove(m) { inScene.delete(m); } };
      blastSafeAt = () => null; blastClearMachines = async () => null; blastWait = async () => {};
      blastRetreatSpot = () => ({ x: 300, z: 0, d: 200 }); blastPeopleWithin = () => false;
      blastChargeModel = () => ({ position: { set() {} } });
      setCarriedObject = o => carried.push(o ? 'charge' : 'none');
      getAnalyticalGroundHeight = () => 0;
      waitForDriveArrival = undefined;
      state.botPos = { x: 100, z: 0 };
      // reach: which spots he really gets to (the rest of his walks give up where he stands)
      var reach = () => true;
      waitForArrival = async () => { walks.push([state.targetPos.x, state.targetPos.z]); if (reach(state.targetPos)) state.botPos = { ...state.targetPos }; };
      blastFxReady = () => {};
    `);
    return ctx;
  };
  it('a face he cannot reach: he walks the charge back and only then puts it down', async () => {
    const ctx = rockSetup();
    runInCtx(ctx, `reach = p => p.x !== 0;`);
    const r = await runInCtx(ctx, `blastRock({ x: 0, z: 0 }).then(res => ({ res, carried: carried.slice(), walks: walks.slice(), placed: inScene.size }))`);
    assert.equal(r.res.why, 'could not reach the face');
    assert.deepEqual(JSON.parse(JSON.stringify(r.walks)), [[0, 0], [100, 0]], 'to the face, then back where he took it from');
    assert.deepEqual([...r.carried], ['charge', 'none']);
    assert.equal(r.placed, 0);
  });
  it('not far enough back, and he cannot get back to the charge: it stays set in the hole', async () => {
    const ctx = rockSetup();
    // he reaches the face, gets only 50 units of the way to the firing point (a blocked path), and cannot get back
    runInCtx(ctx, `var n = 0; reach = p => { if (p.x === 300) { state.botPos = { x: 50, z: 0 }; return false; } return p.x === 0 && n++ === 0; };`);
    const r = await runInCtx(ctx, `blastRock({ x: 0, z: 0 }).then(res => ({ res, placed: inScene.size, left: blastLeftCharges.length }))`);
    assert.equal(r.res.why, 'charge left in the hole');
    assert.equal(r.placed, 1, 'the charge is still in the hole');
    assert.equal(r.left, 1);
    // next time he gets there, the old charge comes out before the new one goes in
    runInCtx(ctx, `reach = () => true; state.botPos = { x: 100, z: 0 }; blastEffect = () => {};`);
    await runInCtx(ctx, `blastRock({ x: 0, z: 0 }).catch(e => e.message)`);
    assert.equal(runInCtx(ctx, 'blastLeftCharges.length'), 0);
  });
});

describe('blasting: the flash, dust and rocks are made once (BUG-146)', () => {
  const load = () => {
    const fs = require('node:fs'), path = require('node:path'), read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), src = read('blasting.js');
    const THREE = require('three'), from = src.indexOf('const BLAST_DUST_S'), to = src.indexOf('// --- The procedure');
    return new Function('THREE', `let low = false, wind = { s: 0, angle: 0 }; const windShown = wind, scene = new THREE.Scene(), hvLow = () => low, getAnalyticalGroundHeight = (x, z) => x > 20 ? 0 : 7; let blastFx = null; const keloEveryFrame = undefined;
      ${read('softdust.js')}
      ${src.slice(from, to)}
      return { scene, blastEffect, blastFrame, wind, now: () => blastFx, low: v => { low = v; } };`)(THREE);
  };
  it('a second blast uses the same light, meshes and materials, and starts them afresh', () => {
    const w = load(), all = r => { const o = []; r.traverse(q => o.push(q, q.material, q.geometry)); return o; };
    w.blastEffect({ x: 1, z: 2 });
    const a = w.now(), first = all(a.root);
    let t = 1000; for (let i = 0; i < 260; i++) w.blastFrame(t += 100);
    assert.equal(w.now(), null); assert.equal(w.scene.children.length, 0, 'over: nothing of it is left in the scene');
    w.blastEffect({ x: 5, z: 6 });
    const b = w.now(); assert.notEqual(a, b); assert.deepEqual(all(b.root).map((q, i) => q === first[i]).filter(q => !q), []);
    assert.equal(b.light.intensity, 60); assert.equal(b.t, 0); assert.ok(b.flying.every(m => !m.down));
    assert.equal(w.scene.children.length, 1);
    w.blastEffect({ x: 7, z: 6 }); assert.equal(w.scene.children.length, 1, 'one goes off while the last still settles');
    w.low(true); w.blastEffect({ x: 7, z: 6 }); assert.equal(w.now().puffs.length, 44); assert.equal(w.scene.children.length, 1);
  });
  it('a blast is three things to draw: its light aside, one of dust and one of rock', () => {
    const w = load(); w.blastEffect({ x: 0, z: 0 }); let n = 0; w.now().root.traverse(o => { if (o.isMesh) n++; }); assert.equal(n, 2);
  });
  it("a row's dust and rock go out of the face, down to its foot, with the wind, and are gone within 20 s", () => {
    const w = load(); w.wind.s = 0.5; w.blastEffect({ x: 15, z: 0 }, { row: [-6, -2, 2, 6].map(z => ({ x: 15, z })), out: { x: 3, z: 0 }, foot: 0, edge: 5 });
    let t = 1000; const F = w.now(), at = F.dust.mesh.geometry.attributes, mid = () => { const n = F.dust.mesh.geometry.instanceCount; let x = 0, a = 0; for (let i = 0; i < n; i++) { x += at.dustAt.getX(i) / n; a += at.dustColour.getW(i); } return { n, x, a }; }, run = s => { for (let i = 0; i < s * 20; i++) w.blastFrame(t += 50); return mid(); };
    const one = run(1), eight = run(7); assert.ok(one.n > 50 && one.x > 2, JSON.stringify(one)); assert.ok(eight.x > one.x + 2, 'on with the wind'); assert.ok(eight.a < one.a * 0.6, 'thinner: ' + one.a + ' ' + eight.a);
    run(2); assert.ok(F.flying.every(m => m.down), 'all of it lies'); assert.ok(F.flying.every(m => m.p.y + 7 - m.r < 1.21), 'none hangs up in the face'); assert.ok(F.flying.filter(m => m.p.x + 15 > 20).length > 40, 'the rock is over the edge'); for (const m of F.flying) assert.ok(m.p.y + 7 < (m.p.x + 15 > 20 ? 0.4 : 7.4), 'on the ground');
    run(13); assert.equal(w.now(), null);
  });
});

describe("the crusher's haze", () => {
  it('stands over the hopper, goes with the wind, and costs nothing out of sight', () => {
    const fs = require('node:fs'), path = require('node:path'), THREE = require('three'), read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), q = read('quarry.js');
    const w = new Function('THREE', `const windShown = { s: 0.5, angle: 0 }, BLAST_GREY = [0.66, 0.65, 0.63], camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 900), quarryDust = new THREE.Group();
      ${read('softdust.js')}
      ${q.slice(q.indexOf('const quarryDustOwn'), q.indexOf('function quarryFrame(now)'))}
      quarryDust.position.set(10, 5, 0); const D = quarryDust.userData.cloud = softDustCloud(26); quarryDust.add(D.mesh); quarryDust.updateMatrixWorld(true);
      const look = (x, z, tx) => { camera.position.set(x, 8, z); camera.lookAt(tx, 6, 0); camera.updateMatrixWorld(true); };
      return { D, look, frame: quarryDustFrame };`)(THREE), at = w.D.mesh.geometry.attributes.dustAt, a = w.D.mesh.geometry.attributes.dustColour;
    w.look(10, 40, 10); w.frame(100); let far = 0, low = 0; for (let i = 0; i < 26; i++) { const x = at.getX(i), y = at.getY(i); assert.ok(Math.abs(x) < 16 && y > -1 && y < 6); assert.ok(a.getW(i) >= 0 && a.getW(i) <= 0.5); if (x > 3) far++; if (x < -3) low++; } assert.ok(far > low, 'down the wind');
    const v = at.version; w.frame(100.1); assert.ok(at.version > v); const u = at.version; w.look(10, 40, 10); w.look(10, 60, 10); w.frame(101); assert.ok(at.version > u);
    const s = at.version; w.look(200, 0, 400); w.frame(102); assert.equal(at.version, s, 'behind the lens: nothing worked out'); w.look(10, 400, 10); w.frame(103); assert.equal(w.D.mesh.visible, false);
  });
});
