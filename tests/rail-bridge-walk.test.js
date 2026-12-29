// Kelo walks under the rail bridge's open spans to the north yard (Jeremiah, 2026-12-21: "Kelo can't walk to
// the north yard, he gets stuck at the bridge, he walks into the wall instead of going through underneath").
// The Pass Road span's parapets are `overhead` colliders (in the way only on top, js/railbridge.js). With his
// clearance the north parapet reaches past the bridge's width, where railBridgeOnTop says 'on top' (it is off
// the spans there), so on the old code the walk grid's row just north of the span was shut from x 44 to 80:
// the walk from town to the north yard came back partial at (59.9, -86.9), in front of the span.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

function setup() {
  const { run, ctx } = loadBundle();
  ctx.__THREE = require('three');
  run(`THREE = Object.assign({}, __THREE, { TextureLoader: function () { this.load = () => new __THREE.Texture(); } });
    if (typeof scene === 'undefined' || !scene) scene = new THREE.Group();
    renderAllUI = () => {};
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true });
    railBridgeRampCache = null; railBridgeBot = null;
    railBuildProfile(); railBuild3D(); railBridgeBuild3D();`);
  return src => JSON.parse(run(`JSON.stringify((() => { ${src} })())`));
}

// Plan the walk, then follow it in 0.25 u steps on the ground: what of the bridge he would touch, and where he
// crosses the bridge's line
const WALK = (f, t) => `state.botPos.x = ${f[0]}; state.botPos.z = ${f[1]}; railBridgeBot = null;
  const f = { x: ${f[0]}, z: ${f[1]} }, t = { x: ${t[0]}, z: ${t[1]} }, path = findPath(f, t), partial = currentPathPartial;
  const B = SITE.railBridge, hits = [], cross = []; let a = f;
  for (const q of path) {
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) / 0.25));
    for (let i = 1; i <= n; i++) {
      const x = a.x + (q.x - a.x) * i / n, z = a.z + (q.z - a.z) * i / n, pz = a.z + (q.z - a.z) * (i - 1) / n;
      const o = railBridgeObstacles.find(o => obstacleProbe(o, x, z).d < KELO_RADIUS - 0.05);
      if (o && hits.length < 4) hits.push([+x.toFixed(1), +z.toFixed(1), o.railBridge]);
      if ((pz - B.z) * (z - B.z) <= 0 && pz !== z) cross.push(+x.toFixed(1));
    }
    a = q;
  }
  const end = path[path.length - 1];
  return { partial, end: [+end.x.toFixed(1), +end.z.toFixed(1)], hits, cross, spans: railBridgeOpenings() };`;

test('from town to the north yard and back: under the Pass Road span, touching nothing of the bridge', () => {
  const J = setup();
  for (const [f, t] of [[[12, -14], [60, -128]], [[60, -128], [12, -14]], [[40, -50], [30, -120]], [[62, -70], [62, -110]]]) {
    const r = J(WALK(f, t));
    assert.ok(!r.partial && Math.hypot(r.end[0] - t[0], r.end[1] - t[1]) < 0.01, `${f} -> ${t}: reached ${r.end} (partial ${r.partial})`);
    assert.deepStrictEqual(r.hits, [], `${f} -> ${t}: walks into the bridge at ${JSON.stringify(r.hits)}`);
    assert.ok(r.cross.length >= 1 && r.cross.every(x => r.spans.some(([a, b]) => x > a + 0.5 && x < b - 0.5)), `${f} -> ${t}: crosses the bridge's line at x ${r.cross} (open spans ${JSON.stringify(r.spans)})`);
  }
});

test('the span\'s parapets stay in the way on top, and its piers and abutment faces under it', () => {
  const J = setup();
  const r = J(`const B = SITE.railBridge, S = B.spans[0], top = railBridgeRawSurfaceAt(62, B.z);
    const par = railBridgeObstacles.find(o => o.overhead && o.railBridge === S.id && o.z < B.z);
    const abut = railBridgeObstacles.find(o => o.under && Math.abs(o.x - (S.o0 - 0.4)) < 1e-6);
    state.botPos.x = 62; state.botPos.z = B.z - 4; railBridgeNoteBot(top);
    const onTop = obstacleProbe(par, 62, B.z - 4.9).d;
    railBridgeBot = null;
    const under = obstacleProbe(par, 62, B.z - 4.9).d, beside = obstacleProbe(par, 62, B.z - B.w / 2 - 0.6).d;
    const face = obstacleProbe(abut, S.o0 + 0.3, B.z).d;
    return { onTop, under: under === Infinity, beside: beside === Infinity, face };`);
  assert.ok(r.onTop < 1, `on top the parapet is in the way (${r.onTop})`);
  assert.strictEqual(r.under, true, 'under the span it is over his head');
  assert.strictEqual(r.beside, true, 'beside the bridge (past its width) it is over his head too');
  assert.ok(r.face < 0.5, `under the span the abutment's face is in the way (${r.face})`);
});

// What he drives keeps the old rule (coordinator, 2026-12-21): the walk may pass under the Pass Road span, a
// machine's grid beside it is as before, and a drive from Bridge Lane to the east ramp takes the deck.
const RIDE = (f) => `const v = { id: 'veh-t', name: 'A dump truck', kind: 'truck', x: ${f[0]}, z: ${f[1]}, rotY: 0, fuel: 100 };
  state.vehicles = [v]; state.riding = v.id; state.ridingMode = 'land';
  const m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.BoxGeometry(9.6, 4, 4))); m.position.set(v.x, 0, v.z); vehicleMeshes[v.id] = m;
  state.botPos.x = ${f[0]}; state.botPos.z = ${f[1]}; railBridgeBot = null; drvLog.length = 0;`;

test('the ground beside the span is open to him on foot, on wheels and in a motor vehicle on the ground (the airplane goes under it on its trailer)', () => {
  const J = setup();
  const cell = `const c = Math.floor((62 - PATH_MIN_X) / PATH_CELL), r = Math.floor((-100.5 - PATH_MIN_Z) / PATH_CELL);`;
  const foot = J(`state.botPos.x = 12; state.botPos.z = -14; ${cell} return pathBlockedGrid({ x: 60, z: -128 }, { x: 12, z: -14 })[r * PATH_COLS + c];`);
  const ride = J(`${RIDE([12, -14])} ${cell} return pathBlockedGrid({ x: 60, z: -128 }, { x: 12, z: -14 })[r * PATH_COLS + c];`);
  const bike = J(`${RIDE([12, -14])} state.vehicles[0].kind = 'bike'; state.vehicles[0].name = 'A bike'; ${cell} return pathBlockedGrid({ x: 60, z: -128 }, { x: 12, z: -14 })[r * PATH_COLS + c];`);
  const scooter = J(`${RIDE([12, -14])} state.vehicles[0].kind = 'scooter'; state.vehicles[0].name = 'An e-scooter'; ${cell} return pathBlockedGrid({ x: 60, z: -128 }, { x: 12, z: -14 })[r * PATH_COLS + c];`);
  assert.strictEqual(foot, 0, 'on foot, just north of the span: open');
  assert.strictEqual(bike, 0, 'on the bike (the footpath rule): open');
  assert.strictEqual(scooter, 0, 'on the e-scooter: open');
  assert.strictEqual(ride, 0, 'in a truck on the ground: open too (it shut the whole of Pass Road there)');
});

test('a drive from Bridge Lane to the east ramp takes the deck', () => {
  const J = setup();
  for (const to of [[160, -94], [240, -121.6]]) {
    const r = J(`${RIDE([-20, -106])} const B = SITE.railBridge, to = { x: ${to[0]}, z: ${to[1]} }, p = findPath({ x: -20, z: -106 }, to);
      const chain = drvLog.find(e => e.what === 'road-chain'), cross = []; let a = { x: -20, z: -106 }, deckPts = 0;
      for (const q of p) { if ((a.z - B.z) * (q.z - B.z) < 0) cross.push(+(a.x + (q.x - a.x) * (B.z - a.z) / (q.z - a.z)).toFixed(1)); a = q; }
      // the legs over the deck: from the west ramp to past the east abutment, along the bridge's line
      for (let i = 1; i < p.length; i++) { const A = p[i - 1], Q = p[i]; if (A.x < B.deck.x0 && Q.x > B.deck.x1 && Math.abs(A.z - B.z) < 2 && Math.abs(Q.z - B.z) < 2) deckPts++; }
      return { partial: currentPathPartial, end: [p[p.length - 1].x, p[p.length - 1].z], roads: chain ? chain.roads : null, cross, deckPts };`);
    assert.ok(!r.partial && Math.hypot(r.end[0] - to[0], r.end[1] - to[1]) < 0.5, `to ${to}: ${JSON.stringify(r)}`);
    assert.ok(r.roads && r.roads.includes('rail_bridge'), `to ${to}: by the road over the bridge (${r.roads})`);
    assert.ok(r.deckPts >= 1 && r.cross.length === 0, `to ${to}: over the deck, never under it (${JSON.stringify(r)})`);
  }
});

// The bridge's east half and ramp run over the plants' box: a drive to them is not sent round the plants' one-way
// loop first (live 2026-12-21: a truck from Bridge Lane to (160, -94) headed for the loop, under the Pass Road span
// or blocked, and gave up after 10.8 s). js/vehicles.js driveVehicleRun.
test('a truck to the bridge\'s east ramp is not sent round the plants\' loop', async () => {
  const { run, ctx } = loadBundle();
  ctx.__THREE = require('three');
  const r = JSON.parse(await run(`(async () => {
    THREE = Object.assign({}, __THREE, { TextureLoader: function () { this.load = () => new __THREE.Texture(); } });
    renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true; scheduleReturnHome = () => {}; windWillCrash = () => false;
    vehicleDestination = (v, t, g) => ({ x: g.x, z: g.z });
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true }); railBridgeRampCache = null;
    const goals = [];
    waitForArrival = async () => { goals.push([state.targetPos.x, state.targetPos.z]); return true; };
    waitForDriveArrival = async () => { goals.push([state.targetPos.x, state.targetPos.z]); state.botPos = { x: state.targetPos.x, z: state.targetPos.z }; return true; };
    const v = { id: 'veh-t', name: 'A dump truck', kind: 'truck', x: -20, z: -106, rotY: 0, fuel: 100 };
    state.vehicles = [v]; state.riding = null; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
    const loop = plantLoopWaypoints(v, vehicleTypeFor(v.name), { x: -20, z: -106 }, { x: 160, z: -94 }).length;
    await driveVehicleRun(v, { x: 160, z: -94 }, 'test');
    const L = SITE.plants.loop;
    return JSON.stringify({ loop, goals, toLoop: goals.filter(g => L.some(p => Math.hypot(g[0] - p[0], g[1] - p[1]) < 0.5)).length });
  })()`));
  assert.ok(r.loop > 0, 'the plants\' box does reach the ramp (the case this guards)');
  assert.strictEqual(r.toLoop, 0, `sent round the loop: ${JSON.stringify(r.goals)}`);
});

// Up on the deck nothing on the ground under it is in the way, and the whole span he is on is at his level (live
// 2026-12-21: a truck from Bridge Lane stopped on the deck at (117.9, -94.3), 42 u short of (160, -94): the station
// platform under the deck, a ground collider, was in its way, and past 12 u ahead the deck counted as the ground
// under it, its piers and the far abutment's face in the way).
test('a truck on the deck: the deck ahead is clear to the east ramp; on the ground under it the platform is still there', () => {
  const J = setup();
  const r = J(`${RIDE([117.9, -94.3])} railBridgeNoteBot(railBridgeRawSurfaceAt(117.9, -94.3));
    const B = SITE.railBridge, ahead = [];
    for (let x = B.deck.x0 + 1; x <= B.deck.x1 + 20; x += 0.5) for (const dz of [-3, 0, 3]) {
      const o = worldObstacles.find(o => obstacleProbe(o, x, B.z + dz).d < 1.6);
      if (o && ahead.length < 5) ahead.push([x, dz, o.railBridge || 'ground', o.x, o.z]);
    }
    const p = findPath({ x: 117.9, z: -94.3 }, { x: 160, z: -94 }), partial = currentPathPartial;
    // on foot on the ground beside the deck, far from it: the platform under the deck is in the way there
    state.riding = null; state.botPos.x = 60; state.botPos.z = -60; railBridgeBot = null;
    const plat = worldObstacles.find(o => !o.railBridge && o.hd > 20 && Math.abs(o.x - 121.66) < 1 && o.z - o.hd < B.z && o.z + o.hd > B.z);
    const under = plat ? obstacleProbe(plat, plat.x, B.z).d : null;
    return { ahead, partial, end: p[p.length - 1], under, found: !!plat };`);
  assert.deepStrictEqual(r.ahead, [], `in the way on the deck: ${JSON.stringify(r.ahead)}`);
  assert.ok(!r.partial && Math.hypot(r.end.x - 160, r.end.z + 94) < 0.5, JSON.stringify(r));
  assert.ok(r.found && r.under < 0, `the platform under the deck is solid on the ground (${r.under})`);
});

// BUG-318: from the east ramp to the west one he turned round and walked down again: the deck more than 12 u ahead of him was
// planned as the ground under it, an abutment's face and the piers across his way.
test('from anywhere on the ramps he is sent over the deck, from the ground up a ramp by its foot, and from the ramp down it', () => {
  const J = setup();
  const PLAN = (f, t, y) => `state.riding = null; state.botPos.x = ${f[0]}; state.botPos.z = ${f[1]}; railBridgeBot = null; ${y ? `railBridgeNoteBot(railBridgeRawSurfaceAt(${f[0]}, ${f[1]}));` : ''}
    const p = findPath({ x: ${f[0]}, z: ${f[1]} }, { x: ${t[0]}, z: ${t[1]} }), partial = currentPathPartial; let len = 0, a = { x: ${f[0]}, z: ${f[1]} };
    for (const q of p) { len += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
    return { partial, end: [a.x, a.z], len, plan: railBridgePlan };`;
  const there = (r, t, what) => assert.ok(!r.partial && !r.plan && Math.hypot(r.end[0] - t[0], r.end[1] - t[1]) < 0.01, `${what}: ${JSON.stringify(r)}`);
  for (const [f, t] of [[[200, -96], [90, -94]], [[192, -97], [90, -94]], [[165, -97], [90, -94]], [[138, -98], [90, -94]], [[116, -95], [90, -94]], [[90, -94], [200, -96]]]) {
    const r = J(PLAN(f, t, true));
    there(r, t, `${f} -> ${t}`);
    assert.ok(r.len < Math.hypot(f[0] - t[0], f[1] - t[1]) + 4, `${f} -> ${t}: straight over the deck (${r.len})`);
  }
  for (const [f, t, y] of [[[20, -50], [200, -96]], [[200, -96], [20, -50], true], [[126, -98], [90, -94]]]) there(J(PLAN(f, t, y)), t, `${f} -> ${t}`);
});

test('his shoreline place is dry, a step from the water', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => { const s = TOWN_LOCATIONS.shoreline, d = z => WATER_LEVEL - getAnalyticalGroundHeight(s.x, z); return [d(s.z), d(s.z + 1.6)]; })())`));
  assert.ok(r[0] < 0 && r[1] > 0, `water over the ground there ${r[0]}, 1 m on ${r[1]}`);
});
test('the low-loader\'s ground beside the bridge is the same whether he is asked on foot or in its cab', () => {
  const ask = setup();
  const r = ask(`worldObstacles = railBridgeObstacles.slice(); obstacleVersion++; drvBadGround = () => false; drvOffGridGrade = () => false; drvInTown = () => false; llDrawnNear = () => false; drvOtherVehicles = () => [];
    const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader', x: 110, z: -60, rotY: 0 }; state.vehicles = [V]; const B = RAIL_BRIDGE; state.botPos = { x: 0, z: 0 }; railBridgeBot = null;
    const spots = []; for (let x = B.deck.x0 - 8; x <= B.deck.x1 + 8; x += 2) for (let k = 0.5; k < 3; k += 0.5) for (const s of [-1, 1]) spots.push({ x, z: B.z + s * (B.w / 2 + k) });
    const look = () => { const room = articRoom(V, { x: B.deck.x0, z: B.z, h: 0 }, [{ x: B.deck.x1, z: B.z }]); return spots.map(q => room(q.x, q.z)).join(''); }, own = () => spots.map(q => worldObstacles.some(o => obstacleProbe(o, q.x, q.z).d < 2) ? 1 : 0).join('');
    state.riding = null; const foot = look(), me = own(); state.riding = 'rig'; const cab = look(), rig = own(); state.riding = null; return { same: foot === cab, differs: me !== rig, after: railBridgeMotorRiding() };`);
  assert.equal(r.same, true); assert.equal(r.differs, true, 'he himself on foot walks where the rig may not, as before'); assert.equal(r.after, false);
});
