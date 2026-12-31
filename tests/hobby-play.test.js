'use strict';
// What he does with the thing of his hobby (js/hobbyplay.js): the yo-yo's string, the rows of the spray can, which play each thing gets, and how a thing is turned
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const THREE = require('three'), root = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(root, 'js', f), 'utf8');
const M = new Function('THREE', src('hobbyplay.js') + '; return { HP_SKATE, hpSkateNew, hpSkateStep, hpDiscAt, HP_YOYO, HP_TOSS, HP_SPRAY, hpYoyoAt, hpSprayAt, hpTurn, hobbyPlayOf, hpViolin, HP_BOW };')(THREE);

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
const roll = (L, room, secs, dt = 1 / 60) => { const S = M.hpSkateNew(L), log = []; for (let t = 0; t < secs; t += dt) { const d = S.d, dir = S.dir, r = room(t, S); M.hpSkateStep(S, dt, r); const x = S.dir * (S.d - L / 2); log.push({ t, x, was: dir * (d - L / 2), v: S.v, does: S.does, room: r, went: S.dir === dir ? S.d - d : 0 }); } return log; };
test('the skateboard rolls from end to end and back without a jump, at 60 and at 10 pictures a second', () => {
  for (const L of [5, 7, 10]) for (const dt of [1 / 60, 0.1]) {
    const log = roll(L, () => Infinity, 30, dt); for (const q of log) { assert.ok(Math.abs(q.x - q.was) <= M.HP_SKATE.top * dt + 1e-6, L + ' at ' + q.t); assert.ok(Math.abs(q.x) <= L / 2 + 1e-6); }
    assert.ok(Math.max(...log.map(q => q.x)) > L / 2 - 0.31 && log.filter((q, i) => i && q.does === 'turn' && log[i - 1].does !== 'turn').length >= 2);
    for (const [i, q] of log.entries()) if (q.does === 'turn') assert.strictEqual(q.v, 0, 'turned round while rolling'); else if (i && q.does === 'wait' && log[i - 1].does === 'brake') assert.fail('stopped for nothing at ' + q.t);
  }
});
test('something on its way: he brakes before it, waits, and goes on when it is gone; is it still there he goes the other way', () => {
  for (const dt of [1 / 60, 0.1]) for (const at of [0.5, 1.5, 2.5, 3.2]) {   // (it comes 1.4 u before him or more, or lies there from then on)
    let wall = null; const L = 10, room = (t, S) => { if (t >= at && wall === null) wall = S.d + 1.5; if (wall === null || t >= at + 3) return Infinity; return Math.max(0, wall - S.d); };
    const log = roll(L, room, 14, dt), held = log.filter(q => q.t >= at && q.t < at + 3); for (const q of held) assert.ok(q.went <= q.room + 1e-6, 'through it at ' + q.t.toFixed(2)); assert.ok(held.some(q => q.does === 'wait') && held[held.length - 1].v === 0);
    assert.ok(log.some(q => q.t > at + 3 && q.v > 1), 'he never went on');
    wall = null; const stays = roll(L, (t, S) => { if (t >= at && wall === null) wall = S.d + 1.5 - L / 2; if (wall === null || S.dir < 0) return Infinity; return Math.max(0, wall - (S.d - L / 2)); }, 16, dt); assert.ok(Math.max(...stays.map(q => q.x)) <= wall + 1e-6); assert.ok(stays.some(q => q.does === 'turn') && stays.some(q => q.x < q.was - 1e-3), 'he stood there for good');
  }
  const turns = q => q.filter((e, i) => i && e.does === 'turn' && q[i - 1].does !== 'turn').length, shut = roll(10, () => 0, 60), mid = roll(10, t => t > 2.5 ? 0 : Infinity, 60); assert.ok(shut.every(q => q.v === 0) && turns(shut) === 0); assert.strictEqual(turns(mid), 1); assert.strictEqual(mid[mid.length - 1].does, 'wait');   // (nothing but standing there helps: at the end of his run, or shut in on both sides)
});
test('the frisbee comes back to him', () => {
  const p = new THREE.Vector3(), q = new THREE.Vector3(); let far = 0; M.hpDiscAt(0, q); for (let k = 0; k <= 1; k += 0.005) { M.hpDiscAt(k, p); assert.ok(p.distanceTo(q) < 0.25); q.copy(p); far = Math.max(far, p.z); assert.ok(p.y > 1); } assert.ok(far > 4.5); assert.ok(q.distanceTo(new THREE.Vector3(0, 1.25, 0.6)) < 0.1);
});
test('every thing he may own for a hobby is really played with; one that is not known keeps the old pose', () => {
  const play = { 'A yo-yo': 'hpYoyo', 'Spinning top': 'hpOnPalm', 'A wind-up frog': 'hpOnPalm', 'A frisbee': 'hpDisc', 'A beach ball': 'hpToss', 'Surfside skateboard': 'hpSkate', 'A ukulele': 'hpStrings', 'A violin': 'hpViolin', 'A keyboard': 'hpDrum', 'Harmonica': 'hpBlow', 'A flute': 'hpBlow', 'A drum': 'hpDrum',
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
test('the violin: its neck in one hand within his arm\'s reach, the bow over the strings before the bridge, drawn across them in the other', () => {
  const more = new THREE.Group(), L = 0.99, play = M.hpViolin({ h: new THREE.Vector3(0.17, L / 2, 0.09), more }), P = { p: new THREE.Vector3(), q: new THREE.Quaternion(), k: 1 }, bow = more.children[0]; let lo = 9, hi = -9;
  for (let t = 0; t < 8; t += 1 / 30) {
    play(t, P); const N = new THREE.Vector3(0, 1, 0).applyQuaternion(P.q), F = new THREE.Vector3(0, 0, 1).applyQuaternion(P.q), B = new THREE.Vector3(-1, 0, 0).applyQuaternion(bow.quaternion), hand = P.l.clone().sub(P.p), at = (0.3 * -L);
    assert.ok(Math.abs(N.dot(B)) < 1e-6 && Math.abs(F.dot(B)) < 1e-6, 'the bow is not square to the strings'); assert.ok(F.y > 0.95, 'its strings do not look up');
    assert.ok(Math.abs(hand.dot(N) - at) < 0.02, 'the bow is not before the bridge'); const d = hand.dot(B); lo = Math.min(lo, -d); hi = Math.max(hi, -d);
    assert.ok(P.r.distanceTo(new THREE.Vector3(0.36, 1.45, 0)) < 0.75 && P.l.distanceTo(new THREE.Vector3(-0.36, 1.45, 0)) < 0.75, 'out of his arms\' reach');
  }
  assert.ok(hi - lo > 0.4 && lo > 0.05 && hi < M.HP_BOW.long, lo + ' to ' + hi);
});
test('"a keyboard" is the one he makes music on, a computer\'s says so', () => {
  const s = src('itemmodels.js'), R = [...s.matchAll(/^  \[(\/.*keyboard.*\/), l => (im\w+)\(l\)\]/gm)].map(m => [new RegExp(m[1].slice(1, -1)), m[2]]), of = n => (R.find(q => q[0].test(n)) || [])[1];
  for (const [n, f] of [['a keyboard', 'imPianoKeyboardModel'], ['keyboard', 'imPianoKeyboardModel'], ['a music keyboard', 'imPianoKeyboardModel'], ['a mechanical keyboard', 'imKeyboardModel'], ['usb keyboard', 'imKeyboardModel']]) assert.strictEqual(of(n), f, n);
});
