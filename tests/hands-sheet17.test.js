// LA's misses of the sweep (Hands #21): the cruiser wheeled beside him, a thin thing across his two hands, his fingers shut on what is thin or slim
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const cut = (s, name) => { const a = s.search(new RegExp('^(async )?function ' + name + '\\(', 'm')); assert.ok(a >= 0, name); const b = s.indexOf('\n    }', a); return s.slice(a, b + 6); };

function wheel(side) {
  const coast = src('lacoast.js'), K = coast.match(/^const LA_WHEEL = .*$/m)[0];
  const kelo = new THREE.Group(), arm = { position: new THREE.Vector3(1, 0, 0) }, bike = new THREE.Group(), st = {};
  // points of the bike (its front +x, its axle along z), as laCruisePoint gives them
  const point = (b, node, m, out) => b.localToWorld(out.set(m[0], m[1], m[2]).multiplyScalar(1.6));
  const make = new Function('THREE', 'keloGroup', 'keloLeftArm', 'laCruisePoint', 'LA_CRUISE', 'laBikeSpinner', 'state', 'indoorTrip', 'setKeloReach', 'clearKeloReach', 'keloReach', 'laWait',
    K + '\n' + cut(coast, 'laWheelStand') + '\n' + cut(coast, 'laWheelBike') + '\nreturn { laWheelStand, laWheelBike, LA_WHEEL };');
  const M = make(THREE, kelo, arm, point, { grip: [0.105, 0.975, 0.31], saddle: [-0.2494, 0.8, 0] }, () => () => {}, { botAltitudeY: 0.2 }, { pos: { y: 0.2 } }, f => { st.fn = f; }, () => { st.fn = null; }, {}, async () => {});
  // the bike points to -z at (10, 5); he stands where laWheelStand says, facing the same way
  const f = { x: 0, z: -1 }, at = M.laWheelStand({ x: 10, z: 5 }, f, side); kelo.position.set(at.x, 0.2, at.z); kelo.rotation.y = Math.PI; bike.position.set(10, 0.2, 5); bike.rotation.y = Math.PI / 2; kelo.updateMatrixWorld(true); bike.updateMatrixWorld(true);
  return { M, kelo, bike, at, w: M.laWheelBike(bike, side) };
}
for (const side of [1, -1]) test(`the cruiser at his hand, he on its ${side > 0 ? 'right' : 'left'}: it stands where it stood as he takes it, and rolls beside him`, () => {
  const { kelo, bike, at, w } = wheel(side);
  assert.ok(Math.abs(at.x - (10 + side * 0.64)) < 1e-9 && at.z > 5, 'beside its line, a little behind its middle');
  const g = w.hold();
  assert.ok(bike.position.distanceTo(new THREE.Vector3(10, 0.2, 5)) < 1e-6, 'it does not move as he takes hold');
  assert.ok(g.own && g.l && g.r);
  for (const p of [g.l, g.r]) assert.ok(Math.hypot(p.x - kelo.position.x, p.z - kelo.position.z) < 0.75, 'grip and saddle an arm away');
  for (let i = 0; i < 40; i++) { kelo.position.z += 0.1; kelo.updateMatrixWorld(true); w.hold(); }
  assert.ok(Math.abs(bike.position.x - 10) < 1e-6 && Math.abs(bike.position.z - 9) < 1e-6, 'back four units with him');
  // into the rack: its own place at the last step, never ahead of him
  w.end.p.set(10.05, 0.25, 5); w.end.q.copy(bike.quaternion); const z0 = kelo.position.z - 4;
  let was = bike.position.z; w.end.near = () => { const left = kelo.position.z - z0; w.end.left.set(0, 0, left); return Math.max(0, Math.min(1, 1.15 - left / 4)); };
  for (let i = 0; i < 40; i++) { kelo.position.z -= 0.1; kelo.updateMatrixWorld(true); w.hold(); assert.ok(Math.abs(was - bike.position.z) < 0.13, 'as fast as he walks'); was = bike.position.z; }
  assert.ok(bike.position.distanceTo(w.end.p) < 1e-6, 'and it stands where it came from');
});

test('a thing long to the front and thin goes across him; a square one does not', () => {
  const code = cut(src('animations.js'), 'keloCarrySize'), f = new Function('THREE', 'keloGroup', '_keloCarryRot', '_keloCarryBox', code + '; return keloCarrySize;')(THREE, new THREE.Group(), new THREE.Euler(), new THREE.Box3());
  const turn = (x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x, y, z)); const s = f(m); return [Boolean(m.userData.carryTurn), s.x]; };
  const near = (a, b) => assert.ok(a[0] === b[0] && Math.abs(a[1] - b[1]) < 1e-6, JSON.stringify([a, b]));
  near(turn(0.067, 0.02, 0.39), [true, 0.39]); near(turn(0.3, 0.1, 0.4), [false, 0.3]); near(turn(0.05, 0.02, 0.2), [false, 0.05]); near(turn(0.4, 0.2, 1), [true, 1]);
});

test('his fingers shut on a sheet by its edges and round a jar, not on a box; never while he takes it', () => {
  const s = src('kelo-handoff.js'), H = { keep: { on: true, obj: null }, up: null, down: null };
  const f = new Function('keloHand', 'keloCarrySize', s.match(/^const KELO_PINCH = .*$/m)[0] + '\n' + cut(s, 'keloHandoffPinch') + '; return keloHandoffPinch;')(H, o => o.size);
  const at = (x, y, z, u = {}) => { H.keep.obj = { userData: u, size: { x, y, z } }; return f(); };
  assert.equal(at(0.35, 0.45, 0.002), 0.72); assert.equal(at(0.14, 0.2, 0.14), 0.5); assert.equal(at(0.6, 0.4, 0.4), null); assert.equal(at(0.35, 0.45, 0.002, { handBars: {} }), null);
  H.up = {}; assert.equal(at(0.35, 0.45, 0.002), null);
});

test('juggling: no hand ever holds two balls, every ball leaves one hand and comes to the other, his hands move without a jump', () => {
  const s = src('hobbies.js'), M = new Function(s.match(/^const HOBBY_JUGGLE = .*$/m)[0] + '\n' + cut(s, 'hobbyJuggleHand') + '\n' + cut(s, 'hobbyJuggleBall') + '; return { J: HOBBY_JUGGLE, hand: hobbyJuggleHand, ball: hobbyJuggleBall };')();
  for (const n of [1, 3]) {
    const last = Array(n).fill(null), was = [null, null];
    for (let t = 1.5; t < 8; t += 1 / 120) {
      const at = Array.from({ length: n }, (_, i) => M.ball(n, i, t)), hold = at.filter(b => b.h !== null).map(b => b.h);
      assert.equal(new Set(hold).size, hold.length, `two balls in a hand at ${t.toFixed(2)}`);
      at.forEach((b, i) => { if (b.h === null) last[i] = b; else if (last[i]) { assert.equal(b.h, last[i].to, 'caught where it was thrown to'); last[i] = null; } });
      for (const h of [0, 1]) { const v = M.hand(n, h, t, new THREE.Vector3()); if (was[h]) assert.ok(v.distanceTo(was[h]) < 0.04, 'smooth'); was[h] = v; assert.equal(Math.sign(v.x), h ? 1 : -1); }
      // (a hand that holds a ball is on its scoop, from the outside in)
      at.forEach(b => { if (b.h !== null) assert.ok(b.u < M.J.rest); });
    }
  }
});
