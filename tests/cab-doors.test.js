'use strict';
// Cab doors by his hand (js/cabdoors.js): a door he can work turns only while his palm is on its handle or its pull, the handle is within
// reach of a man on the ground, and he stands clear of its sweep all the way round.
const { describe, it } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/cabdoors.js'), 'utf8'), U = 1.6;
function world() {
  const log = [], obj = () => { const o = new THREE.Object3D(); o.updateMatrixWorld(true); return o; }, D = new THREE.Object3D(), m = new THREE.Object3D(); m.add(D); D.position.set(0.98 * U, 0, -0.8 * U); m.userData = { door: D, doorHinge: 'front' }; m.updateMatrixWorld(true);
  const ctx = vm.createContext({ THREE, Math, Map, Object, Boolean, String, KELO_PALM: 0.06, smoothstep: x => x * x * (3 - 2 * x), keloCabOf: () => ({ model: { userData: { glbModel: 'x/pickup.glb' } }, steps: [] }), boardNote: w => log.push(w), state: {}, vehClimb: null,
    keloLeftHand: obj(), keloRightHand: obj(), keloLeftElbow: obj(), keloRightElbow: obj() });
  vm.runInContext(src.slice(0, src.indexOf("if (typeof updateVehicles === 'function'")) + ';globalThis.X = { KELO_DOORS, KELO_DOOR, keloDoorPoint, keloDoorTurn, keloDoorAt, keloDoorWayAt, keloDoorWayFit, boardHandles, keloDoorStuck, keloDoorLet, keloDoorBackTurn };', ctx);
  const put = p => { const h = ctx.keloRightHand, e = ctx.keloRightElbow; e.position.copy(p).add(new THREE.Vector3(0, 0.38, 0)); h.position.copy(p).add(new THREE.Vector3(0, 0.06, 0)); h.updateMatrixWorld(true); e.updateMatrixWorld(true); };
  return { ctx, X: ctx.X, m, D, log, put, S: { m, D, K: ctx.X.KELO_DOORS.pickup, s: 'r', v: {} } };
}
describe('cab doors by his hand', () => {
  it('no hand on it: the door stays where it is; with his palm on the handle it turns, and stops when he lets go', () => {
    const { X, D, put, S } = world(), K = S.K, at = new THREE.Vector3();
    put(new THREE.Vector3(0, 5, 0)); for (let i = 0; i < 30; i++) X.keloDoorTurn(S, K.out, K.open, 1 / 30); assert.strictEqual(D.rotation.y, 0); S.off = 0;
    for (let i = 0; i < 15; i++) { put(X.keloDoorPoint(S.m, K, K.out, X.keloDoorAt(S), at)); X.keloDoorTurn(S, K.out, K.open, 1 / 30); }
    const a = X.keloDoorAt(S); assert.ok(a > 0.4, 'turned ' + a); assert.ok(D.rotation.y < 0, 'a front hinged door opens outward');
    put(new THREE.Vector3(0, 5, 0)); X.keloDoorTurn(S, K.out, K.open, 1 / 30); assert.strictEqual(X.keloDoorAt(S), a);
  });
  it('the marks go round with the door', () => {
    const { X, D, m, S } = world(); D.rotation.y = -0.8; const [out] = X.boardHandles(m), want = D.localToWorld(new THREE.Vector3((S.K.out[0] - 0.98) * U, S.K.out[1] * U, (S.K.out[2] + 0.8) * U)); assert.ok(out.distanceTo(want) < 1e-6);
  });
  it('every door: the handle in his reach from the ground, or from the step he works it from (1.4 m), he clear of the door all the way round', () => {
    const { X } = world();
    for (const [n, K] of Object.entries(X.KELO_DOORS)) { assert.ok(K.out[1] <= 1.4 + (K.perch ? K.step : 0), n + ' handle ' + K.out[1]); const s = K.hinge[0] > K.out[0] ? -1 : 1;
      for (let a = 0; a <= K.open; a += 0.05) { const [x, z] = X.keloDoorWayAt(K, a), ex = K.hinge[0] + s * K.len * Math.cos(a), ez = K.hinge[1] + Math.sign(K.hinge[1]) * K.len * Math.sin(a), t = Math.max(0, Math.min(1, ((x - K.hinge[0]) * (ex - K.hinge[0]) + (z - K.hinge[1]) * (ez - K.hinge[1])) / K.len ** 2)), d = Math.hypot(x - K.hinge[0] - t * (ex - K.hinge[0]), z - K.hinge[1] - t * (ez - K.hinge[1]));
        assert.ok(d > 0.22, n + ' at ' + a.toFixed(2) + ' rad: ' + d.toFixed(2) + ' m'); } }
  });
  it('a door that hangs in a frame of its own size (the mixer file, in metres): its marks and his place are the same in the world', () => {
    const { X, D, m, S } = world(), a = X.keloDoorPoint(m, S.K, S.K.out, 0.6, new THREE.Vector3()), F = new THREE.Object3D(); F.scale.setScalar(U); m.add(F); F.add(D); D.position.divideScalar(U); m.updateMatrixWorld(true);
    assert.ok(X.keloDoorPoint(m, S.K, S.K.out, 0.6, new THREE.Vector3()).distanceTo(a) < 1e-6);
  });
  it('the ground lower than the vehicle: he stands nearer to the handle, never in the door', () => {
    const { X, S } = world(), K = S.K; S.up = true; const d = y => { S.y = y; const [x, z] = X.keloDoorWayFit(S, 0); return [Math.hypot(x - K.out[0], z - K.out[2]), K.hinge[1] - z]; };
    const level = d(-0.4 * U), low = d(-0.75 * U); assert.ok(low[0] < level[0] - 0.02, level + ' / ' + low); assert.ok(low[1] > 0.2, 'from the door ' + low[1]);
  });
  it('getting out: he waits while the door moves, and goes on when his arm has it no further', () => {
    const { X } = world(), S = { on: null, handT: 0 }, dt = 1 / 30; let a = 0;
    for (let i = 0; i < 12; i++) assert.ok(!X.keloDoorStuck(S, a, dt), 'his hand is not on it yet');
    S.on = [0, 0, 0]; S.handT = 1; for (let i = 0; i < 12; i++) assert.ok(!X.keloDoorStuck(S, a += 0.02, dt), 'it moves');
    let n = 0; while (!X.keloDoorStuck(S, a, dt) && n < 60) n++; assert.ok(n * dt < 0.2, 'waited ' + (n * dt).toFixed(2) + ' s');
  });
  it('the door shut: he turns to where he is going step by step, never round in one frame, out and in', () => {
    const { X } = world(), dt = 1 / 30, S = { let: 0, yaw: 1.95, on: [0, 0, 0] }; let n = 0, was = S.yaw, on = true;
    while (on && n < 60) { on = X.keloDoorLet(S, 3.35, dt); assert.ok(Math.abs(S.yaw - was) < 0.16, 'turned ' + (S.yaw - was)); was = S.yaw; n++; }
    assert.ok(Math.abs(S.yaw - 3.35) < 0.03 && n * dt >= 0.29 && n * dt < 0.5, S.yaw + ' after ' + (n * dt).toFixed(2) + ' s');
    const I = { let: 0 }; was = 1.0; for (let i = 0; i < 12; i++) { const y = X.keloDoorBackTurn(I, 1.0, 0.38); assert.ok(Math.abs(y - was) < 0.11, 'in: ' + (y - was)); was = y; I.let += dt; } assert.ok(Math.abs(was - 0.38) < 1e-6);
  });
  it('his hand slides along the pull inside: the checker knows it everywhere on it, no two marks more than 8 cm apart', () => {
    const { X, m, D } = world(), P = X.KELO_DOORS.pickup;
    for (const K of Object.values(X.KELO_DOORS).filter(k => k.rail)) { const keep = { ...P }; Object.keys(P).forEach(k => delete P[k]); Object.assign(P, K);
      const h = X.boardHandles(m).slice(2).map(p => p.clone()), gap = Math.max(...h.slice(1).map((p, i) => p.distanceTo(h[i]) / U)), all = h[0].distanceTo(h[h.length - 1]) / U; assert.ok(gap < 0.08 && Math.abs(all - (K.rail[1] - K.rail[0])) < 1e-6, gap + ' of ' + all); Object.keys(P).forEach(k => delete P[k]); Object.assign(P, keep); }
  });
  it('a door hinged behind him: he turns to it from the hips and back again, never in a jump; pushed from the seat it swings on for less than 0.3 s', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/cabdoors.js'), 'utf8'), T = src.match(/const KELO_DOOR_TWIST = \{[^}]*\};/)[0], f = src.match(/function keloDoorTwist\([\s\S]*?\n    \}/)[0], V = require('../node_modules/three').Vector3;
    const c = require('node:vm').createContext({ Math, V }), r = JSON.parse(require('node:vm').runInContext(`var KELO_DOOR_TUCK = [], keloGroup = { position: new V(), rotation: { y: 0 } }, _kdA = new V(), keloDoorAt = () => 0.5, keloDoorPoint = (m, K, p, a, o) => o.set(p[0], 0, p[2]); ${T} ${f}
      const S = { K: { back: true }, part: 'climb', dir: 'in', s: 'l', on: [-0.4, 0, -0.5] }, out = []; for (let i = 0; i < 90; i++) { if (i === 45) S.on = null; keloGroup.rotation.y = 0; keloDoorTwist(S, 1 / 30); out.push(keloGroup.rotation.y); } JSON.stringify({ out, most: KELO_DOOR_TWIST.in, rate: KELO_DOOR_TWIST.rate });`, c));
    assert.ok(Math.abs(r.out[44] + r.most) < 1e-6, 'turned to its side: ' + r.out[44]); assert.ok(Math.abs(r.out[89]) < 1e-6, 'and back');
    for (let i = 1; i < 90; i++) assert.ok(Math.abs(r.out[i] - r.out[i - 1]) <= r.rate / 30 + 1e-6);
    const K = src.match(/excavator: \{.*open: ([\d.]+)/), v = +src.match(/shove: ([\d.]+)/)[1]; let a = 0.4, w = v, t = 0; while (a < +K[1]) { w = Math.max(1, w - 2 / 60); a += w / 60; t += 1 / 60; } assert.ok(t < 0.3, t + ' s');
  });
  it('a back-hinged door is his to work only from the ground beside it, never up on a trailer', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/cabdoors.js'), 'utf8'), f = src.match(/function keloDoorOf\([\s\S]*?\n    \}/)[0], deck = +src.match(/deck: ([\d.]+) \* 1\.6/)[1] * 1.6;
    const at = (glb, y) => Boolean(require('node:vm').runInNewContext(`${f} keloDoorOf({ position: { x: 0, y: ${y}, z: 0 }, userData: { door: { parent: {} } } })`, { KELO_DOOR: { deck }, KELO_DOORS: { excavator: { back: true }, pickup: {} }, getIslandGroundHeight: () => 1, keloCabOf: () => ({ model: { userData: { glbModel: 'vehicles/' + glb + '.glb' } } }) }));
    assert.equal(at('excavator', 1.03), true); assert.equal(at('excavator', 2.69), false); assert.equal(at('pickup', 2.69), true);
  });
});
describe('BUG-817: whatever happens to the machine while he is at its door', () => {
  it('every door keeps its measures till he is done, in and out: level, on a slope, lifted 1.67 u; then a back-hinged one up there is not worked any more', () => {
    for (const n of Object.keys(world().X.KELO_DOORS)) for (const dir of ['in', 'out']) {
      const { ctx, m } = world(), run = s => vm.runInContext(s, ctx); Object.assign(ctx, { __m: m, __n: n, getIslandGroundHeight: () => 0, keloCabOf: () => ({ model: { userData: { glbModel: 'x/' + n + '.glb' } }, steps: [1], bar: null }) });
      run(`keloDoor = { m: __m, v: {}, K: keloDoorOf(__m), dir: '${dir}', part: 'perch' }`); assert.ok(run('keloDoor.K === KELO_DOORS[__n]'), n);
      const mark = () => m.worldToLocal(run('keloDoorStand(__m, 0.3, -1.3, new THREE.Vector3())').clone()), low = mark();
      for (const [y, x, z] of [[0, 0.1, 0.08], [1.67, 0, 0], [1.67, 0.1, -0.1], [-0.6, 0, 0]]) { m.position.y = y; m.rotation.x = x; m.rotation.z = z; m.updateMatrixWorld(true); assert.ok(mark().distanceTo(low) < 1e-9, `${n} ${dir} ${y}`); assert.ok(run('boardHandles(__m).length') >= 2, n + ': his palm is on it'); }
      m.position.y = 1.67; run('keloDoor = null'); assert.equal(run('keloDoorOf(__m)') === null, Boolean(run('KELO_DOORS[__n].back')), n);
    }
  });
  it('nothing asked during a climb asks keloDoorOf again: only before one', () => {
    const at = src.split('\n').filter(l => !/^\s*\/\//.test(l)).filter(l => /keloDoorOf\(/.test(l)).map(l => l.trim().slice(0, 34));
    assert.deepEqual(at, ['function keloDoorOf(m) {', 'const keloDoorNow = m => (keloDoor', 'const K = keloDoorOf(m), C = keloCa', 'if (last !== state.riding) { last =', "if (out && (!S || S.dir !== 'out' |", "const m = dir === 'out' && v && veh", 'const p = doorBaseSpot(v), m = p &&'].map(s => s.slice(0, 34)), 'a new one: keloDoorNow, if he may be at the door then');
  });
  it('a save made while he stood frozen: nothing of the door is in it, and loaded he is at none', () => {
    const js = path.join(__dirname, '../js'); for (const f of fs.readdirSync(js).filter(f => f.endsWith('.js'))) assert.ok(!/(state|v)\.(keloDoor|doorRoom)\b/.test(fs.readFileSync(path.join(js, f), 'utf8')), f);
    assert.equal(vm.runInContext('keloDoor', world().ctx), null);
  });
});
describe('little room beside the pickup', () => {
  it('the narrow way is nearer to it at every point and still clear of the door; in the open the full one, once a place', () => {
    const { ctx, X, m } = world(), K = X.KELO_DOORS.pickup, T = K.tight, far = q => Math.max(...q.way.map(w => -w[2]), -q.via[1]);
    assert.ok(far(T) < 1.9 && far(K) > 2.1, far(T) + ' / ' + far(K));
    for (let a = 0; a <= T.open; a += 0.05) { const [x, z] = X.keloDoorWayAt(T, a), ex = T.hinge[0] - T.len * Math.cos(a), ez = T.hinge[1] - T.len * Math.sin(a), t = Math.max(0, Math.min(1, ((x - T.hinge[0]) * (ex - T.hinge[0]) + (z - T.hinge[1]) * (ez - T.hinge[1])) / T.len ** 2)), d = Math.hypot(x - T.hinge[0] - t * (ex - T.hinge[0]), z - T.hinge[1] - t * (ez - T.hinge[1])); assert.ok(d > 0.22, a.toFixed(2) + ' rad: ' + d.toFixed(2) + ' m'); }
    const run = s => vm.runInContext(s, ctx); ctx.vehicleMeshes = { p: m }; ctx.obstacleProbe = (o, x, z) => { ctx.asked++; return { d: Math.hypot(o.x - x, o.z - z) - o.r }; }; ctx.asked = 0; ctx.__m = m;
    ctx.worldObstacles = [{ x: 50, z: 50, r: 1 }]; assert.strictEqual(run('keloDoorOf(__m)'), K); const n = ctx.asked; run('keloDoorOf(__m)'); assert.strictEqual(ctx.asked, n, 'asked once a place');
    m.position.x = 5; m.updateMatrixWorld(true); ctx.worldObstacles = [{ x: 5 + 0.45 * U, z: -2.6 * U, r: 0.3 }]; assert.strictEqual(run('keloDoorOf(__m)'), T, 'a pump behind him');
  });
});
