'use strict';
// What he does with the thing of his hobby (js/hobbyplay.js): the yo-yo's string, the rows of the spray can, which play each thing gets, and how a thing is turned
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const THREE = require('three'), root = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(root, 'js', f), 'utf8');
const M = new Function('THREE', src('hobbyplay.js') + '; return { HP_SKATE, hpSkateRun, hpDiscAt, HP_YOYO, HP_TOSS, HP_SPRAY, hpYoyoAt, hpSprayAt, hpTurn, hobbyPlayOf };')(THREE);

test('the yo-yo runs down, stays down, and is back in his hand before the next throw, without a jump', () => {
  const Y = M.HP_YOYO; assert.strictEqual(M.hpYoyoAt(0), 0); assert.strictEqual(M.hpYoyoAt(Y.down + 0.2), 1);
  assert.strictEqual(M.hpYoyoAt(Y.every - 0.01), 0);
  let was = 0; for (let t = 0; t < 2 * Y.every; t += 1 / 60) { const k = M.hpYoyoAt(t); assert.ok(k >= 0 && k <= 1); assert.ok(Math.abs(k - was) < 0.11, 't ' + t.toFixed(2) + ': ' + (k - was)); was = k; }
});
test('the spray can goes over the whole canvas, from the top row down, without a jump', () => {
  let was = M.hpSprayAt(0), seen = new Set(); assert.ok(was.v < 0.2);
  for (let k = 0; k <= 1; k += 0.001) { const p = M.hpSprayAt(k); assert.ok(p.u >= 0 && p.u <= 1 && p.v >= 0 && p.v <= 1.08, JSON.stringify(p)); assert.ok(Math.hypot(p.u - was.u, p.v - was.v) < 0.09); assert.ok(p.v >= was.v - 1e-9); was = p; seen.add(Math.round(p.u * 4) + ',' + Math.round(p.v * 4)); }
  for (let u = 1; u <= 3; u++) for (let v = 1; v <= 4; v++) assert.ok(seen.has(u + ',' + v), 'never at ' + u + ',' + v);
});
test('the skateboard run goes from end to end without a jump, and the frisbee comes back to him', () => {
  for (const L of [5, 7, 10]) { let was = 0, t = 0, R; for (; t < 30; t += 1 / 60) { R = M.hpSkateRun(L, t); assert.ok(R.d >= was - 1e-9 && R.d - was < 0.06, L + ' at ' + t.toFixed(2)); was = R.d; if (R.over) break; } assert.ok(R.over); assert.ok(Math.abs(was - L) < 1e-6); }
  const p = new THREE.Vector3(), q = new THREE.Vector3(); let far = 0; M.hpDiscAt(0, q); for (let k = 0; k <= 1; k += 0.005) { M.hpDiscAt(k, p); assert.ok(p.distanceTo(q) < 0.25); q.copy(p); far = Math.max(far, p.z); assert.ok(p.y > 1); } assert.ok(far > 4.5); assert.ok(q.distanceTo(new THREE.Vector3(0, 1.25, 0.6)) < 0.1);
});
test('every thing he may own for a hobby is really played with; one that is not known keeps the old pose', () => {
  const play = { 'A yo-yo': 'hpYoyo', 'Spinning top': 'hpOnPalm', 'A wind-up frog': 'hpOnPalm', 'A frisbee': 'hpDisc', 'A beach ball': 'hpToss', 'Surfside skateboard': 'hpSkate', 'A ukulele': 'hpStrings', 'Harmonica': 'hpBlow', 'A flute': 'hpBlow', 'A drum': 'hpDrum',
    'A camera': 'hpLook', 'A pair of binoculars': 'hpLook', 'A kaleidoscope': 'hpLook', 'A field microphone': 'hpListen', 'A 3D puzzle cube': 'hpTurnOver' };
  for (const n in play) assert.strictEqual((M.hobbyPlayOf(n) || {}).name, play[n], n);
  for (const n of ['A roll of camera film', 'A good book', '']) assert.strictEqual(M.hobbyPlayOf(n), null, n);
});
test('a thing is turned with its own axis along the way asked, right-handed', () => {
  const v = (x, y, z) => new THREE.Vector3(x, y, z), q = new THREE.Quaternion();
  for (const [a, b] of [['x', 'y'], ['y', 'z'], ['z', 'y'], ['x', 'z']]) { const A = v(0.8, 0.3, 0.5).normalize(), ax = v(+(a === 'x'), +(a === 'y'), +(a === 'z')); M.hpTurn(q, a, A, b, v(0, 1, 0.2)); assert.ok(Math.abs(q.length() - 1) < 1e-6); assert.ok(ax.applyQuaternion(q).distanceTo(A) < 1e-6, a + b); }
});
test('his hobby begins with it, and gives the thing back', () => {
  const h = src('hobbies.js'); assert.match(h, /startHobbyPlay\(hobby\)/); assert.match(h, /startSpraying\(mural, ms\)/); assert.match(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), /hobbies\.js"><\/script>\s*<script src="\.\/js\/hobbyplay\.js"/);
  const k = src('knowhow.js'), s = k.slice(k.indexOf('async function stargaze('), k.indexOf('async function stargaze(') + 6000); assert.match(s, /placed = await scopeSetUp\(\)/); assert.match(s, /lies: true/);   // (one telescope, not two)
});
