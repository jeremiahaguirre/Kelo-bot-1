'use strict';
// The roller coaster on LA's pier (js/lacoast.js): the cars go the way the track goes, he sits in the front one's own frame and holds its bar, and he steps over its side.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), coast = src('lacoast.js'), cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const seatAt = new Function(cut(coast, 'const _csOut', '// His hands on the lap bar') + '; return laCoasterSeat;')();

test('his seat is a fixed place in the car, on the level, up the lift hill and down the drop, in every direction', () => {
  for (const yaw of [0, 1, 2.5, -2]) for (const pitch of [0, 0.5, -0.8]) {
    const f = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), s = { ...seatAt(f, 0.15, 0.4) };
    // the car as the game turns it: its own +x along the track
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(f, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2));
    assert.ok(new THREE.Vector3(1, 0, 0).applyQuaternion(q).distanceTo(f) < 1e-6); assert.ok(new THREE.Vector3(0.15, 0.4, 0).applyQuaternion(q).distanceTo(new THREE.Vector3(s.x, s.y, s.z)) < 1e-6);
    // and he, turned and leaned (basements.js: YXZ), is upright in it
    const him = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.lean, yaw, 0, 'YXZ')); assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(him).distanceTo(new THREE.Vector3(0, 1, 0).applyQuaternion(q)) < 1e-6);
  }
});
test('the cars are turned in the frame they stand in, and drawn where he is drawn', () => {
  const tick = cut(coast, 'const C = W.coaster, len = C.len;', '// The tilting-arm ride'); assert.doesNotMatch(tick, /\bc\.lookAt\(/); assert.match(tick, /setFromRotationMatrix\(_cm\.lookAt\(_cq, _cp, _cu\)\)/); assert.match(tick, /const u = \(shown - i \* 2\.6/);
  const ride = cut(coast, 'async function laRideCoaster', '// The coaster\'s cars'); assert.match(ride, /setKeloReach\(hands = laCoasterHands\(\)/); assert.match(ride, /finally \{[^}]*clearKeloReach\(hands\); indoorTrip\.carries = false;/); assert.match(src('motion.js'), /indoorTrip\.carries/);
});
test('he gets in over its low side: both feet higher than it while they cross it, and down inside', () => {
  const S = new Function(cut(src('boarding.js'), 'const STEP_OVER = {', 'const STEP_FOOT_S') + '; return STEP_OVER.coaster;')(), rim = 0.31 + 0.02, side = z => Math.abs(z - 0.53) < 0.06;   // (m over the platform; the side stands from .515 to .564 out)
  const seat = { in: [0.4, 0.17, -0.12], out: [0.4, 0.17, 0.12] };
  for (const f of ['in', 'out']) { let was = S.stand[f], crossed = 0; const keys = [...S.keys.map(k => (k[f] === 'seat' ? seat[f] : k[f] || was)), seat[f]]; for (const k of keys) { for (let u = 0; u <= 1; u += 0.02) { const p = was.map((v, i) => v + (k[i] - v) * u); if (side(p[2])) { crossed++; assert.ok(p[1] - 0.094 > rim, f + ' foot through the side at ' + p); } } was = k; } assert.ok(crossed, f + ' never crosses'); }
});
test('the arcade game goes with his stick and his button: it is hit only by shots, and runs on for minutes', () => {
  let n = 0; const rnd = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647, make = new Function(cut(coast, 'function laArcadeGame', '// ...on the screen of machine m') + '; return laArcadeGame;')();
  const G = make(rnd), x0 = G.x; for (let i = 0; i < 20; i++) G.step(0.03, 1, false); assert.ok(G.x > x0); for (let i = 0; i < 60; i++) G.step(0.03, -1, false); assert.ok(G.x < x0);
  const idle = make(rnd); for (let i = 0; i < 4000; i++) idle.step(0.03, 0, false); assert.strictEqual(idle.best, 0);
  const H = make(rnd); for (let i = 0; i < 4000; i++) { const f = H.foes[0]; H.step(0.03, f ? Math.sign(f.x - H.x) * Math.min(1, Math.abs(f.x - H.x) * 20) : 0, i % 16 === 0); assert.ok(H.x >= 0.07 && H.x <= 0.93 && H.shots.length < 12 && H.foes.length < 20); } assert.ok(H.best > 50, 'best ' + H.best);
});
