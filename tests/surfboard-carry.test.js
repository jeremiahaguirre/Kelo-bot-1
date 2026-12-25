'use strict';
// He carries a surfboard upright outdoors in LA, nose first only under a roof (BUG-331; js/longtools.js)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
it('a surfboard stands upright in his hands on the streets and the beach of LA, and goes nose first only in a shop', () => {
  const s = read('js/longtools.js'), at = s.indexOf('function keloLongIndoors()'), roof = (trip, la, obj) => new Function('indoorTrip', 'laTrip', 'obj', s.slice(at, s.indexOf('// The board on the water beside him')) + 'return keloLongUnderRoof(obj);')(trip, la, obj);
  assert.equal(roof({ active: true }, { phase: 'la', room: null }), false); assert.equal(roof({ active: true }, { phase: 'la', room: { id: 'pacificSurf' } }), true);
  assert.equal(roof({ active: true }, { phase: 'home', room: null }), true); assert.equal(roof({ active: false }, { phase: 'home' }), false);
  assert.equal(roof({ active: true }, { phase: 'la', room: { id: 'pacificSurf' } }, { userData: { roomAbove: true } }), false);   // (upright still at the rack, under the high ceiling)
  assert.match(s, /if \(board\) G\.inside = dampTo\([^;]*keloLongUnderRoof\(obj\)/);
});

it('down the sand and back he has it under one arm, and before him again where he steps into the water or onto the boardwalk', () => {
  const s = read('js/lacoast.js'), a = s.indexOf('async function laRentSurfboard'), f = s.slice(a, s.indexOf('async function laGoSurfing', a));
  assert.deepEqual([...f.matchAll(/await tuck\((true|false)\)/g)].map(m => m[1]), ['true', 'false', 'true', 'false', 'true', 'false']);   // (he waxes it on the sand going, and dries himself off there coming; in the water it never stands upright before him)
  const say = ['await laWaxBoard()', 'await laWadeOut(', 'laBoardAfloat()', 'await laSurfSession(ride)', 'laBoardBeside(b)', 'await laShakeDry()'].map(w => f.indexOf(w));
  assert.ok(say[0] > 0 && say.every((x, i) => !i || x > say[i - 1]), say.join());
  assert.match(read('js/longtools.js'), /if \(G\.oneHand\) G\.reach\.l = null;/);
  // (the board is laid on the water, he stands on the sand under it: he walked on the water there)
  assert.match(read('js/lacoast.js'), /const laWadeAt = \(x, z\) => \(\{ x, z, y: laGroundLocal\(x, z\) \}\)/);
  assert.match(read('js/kelo-handoff.js'), /Number\.isFinite\(opts\.floor\) \? opts\.floor : keloHandoffFloorY\(\)/);
});

it('he pays for a board once, however often the page is loaded before it is back in its rack', async () => {
  const s = read('js/lacoast.js'), f = s.slice(s.indexOf('const LA_SURF_RENT'), s.indexOf('// (he does not think of it in the dark')), S = {}, paid = new Function('laState', f + 'return { laSurfPaid, LA_SURF_RENT };')(() => S);
  assert.equal(paid.LA_SURF_RENT, 18); assert.equal(paid.laSurfPaid(), false);
  S.surfPaid = Date.now() - 60000; assert.equal(paid.laSurfPaid(), true);
  S.surfPaid = Date.now() - 3 * 3600000; assert.equal(paid.laSurfPaid(), false);   // (the note that brings him back to LA is old by then too)
  const r = s.slice(s.indexOf('async function laRentSurfboard'), s.indexOf('async function laGoSurfing'));
  assert.ok(r.indexOf('if (laSurfPaid())') < r.indexOf('walletSpend(LA_SURF_RENT') && r.indexOf('walletSpend(') === r.lastIndexOf('walletSpend('));
  assert.ok(r.indexOf('surfPaid = 0') > r.indexOf('laStockReturn('));
});

it('the battens of the surf shop\'s front leave its door and its windows open', () => {
  const s = read('js/lacoast.js'), a = s.indexOf('const LA_SURF_HOLES'), { laSurfBattens: at, LA_SURF_HOLES: H } = new Function(s.slice(a, s.indexOf('function laBeachSurf')) + 'return { laSurfBattens, LA_SURF_HOLES };')();
  assert.deepEqual(at(0, 9), [[4.8, 9]]); assert.deepEqual(at(3, 9), [[0, 9]]); assert.deepEqual(at(-6, 9), [[0, 1.2], [5, 9]]);
  for (let x = -13.6; x < 14; x += 0.85) for (const [y0, y1] of at(x, 9)) for (const h of H) assert.ok(x + 0.03 < h.x0 || x - 0.03 > h.x1 || y1 <= h.y0 || y0 >= h.y1, `${x}`);
});

it('he thinks of surfing by himself, but not in the dark, called home or without the money', () => {
  const s = read('js/lacoast.js'), a = s.indexOf('const LA_COAST_CAN'), can = (paid, money, home, no) => new Function('laSurfPaid', 'walletCanAfford', 'laSurferHomeward', 'laSurferNo', 'LA_SURF_RENT', s.slice(a, s.indexOf('\n', a)) + 'return LA_COAST_CAN;')(() => paid, n => money >= n, () => home, () => no, 18);
  assert.equal(can(false, 100, false, '').pacificSurf(), true); assert.equal(can(false, 10, false, '').pacificSurf(), false); assert.equal(can(true, 0, false, '').pacificSurf(), true); assert.equal(can(false, 100, true, 'dark').pacificSurf(), false);
  assert.equal(can(false, 100, false, 'dark').beach(), false); assert.equal(can(false, 100, false, '').beach(), true);
  assert.match(s, /\['pacificSurf', 0\.6, laRentSurfboard\]/); assert.match(s, /can \? \(\) => \(can\(\) \? w : 0\) : w/);
});

it('as he wades in the board tips over from under his arm on to the water, deck up, and his palm goes over its rail on to the deck', () => {
  const s = read('js/longtools.js'), a = s.indexOf('const KELO_ARM_CARRY'), b = s.indexOf('const keloLongRibsOf'), c = s.indexOf('const keloLongPalmAt'), d = s.indexOf('// How far to his side its middle swims');
  const { at, C } = new Function('THREE', 'smoothstep', s.slice(a, b) + s.slice(c, d) + 'return { at: keloLongWadeAt, C: KELO_WADE };')(THREE, x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); });
  const wide = 0.9, thick = 0.11, ribs = 0.36, y = 0.85, out = { P: new THREE.Vector3(), q: new THREE.Quaternion(), R: new THREE.Vector3() }, arm = { P: new THREE.Vector3(ribs + 0.05 + thick / 2, 0.94, 0.04), q: new THREE.Quaternion(), R: 0.04, off: thick / 2 + 0.045 };
  let was = null, most = 0;
  for (let w = 0; w <= 1.0001; w += 0.02) {
    at(Math.min(1, w), arm, wide, thick, y, ribs, out);
    // (the board's plane: up along its width, the outer face's side; his palm never in it, and never far off it)
    const W = new THREE.Vector3(0, 1, 0).applyQuaternion(out.q), N = new THREE.Vector3(1, 0, 0).applyQuaternion(out.q), r = out.R.clone().sub(out.P), n = Math.abs(r.dot(N)) - thick / 2, u = Math.abs(r.dot(W)) - wide / 2;
    assert.ok(Math.max(n, u) > 0.015, `palm in the board at ${w.toFixed(2)}: ${n} ${u}`); assert.ok(Math.max(n, 0) < 0.09 && Math.max(u, 0) < 0.12, `palm off it at ${w.toFixed(2)}: ${n} ${u}`);
    assert.ok(out.P.x - wide / 2 * Math.abs(W.x) - thick / 2 * Math.abs(N.x) > ribs, `through his ribs at ${w}`);
    if (was) most = Math.max(most, was.distanceTo(out.R)); was = out.R.clone();
  }
  assert.ok(most < 0.12, `his palm jumps ${most}`);
  const deck = new THREE.Vector3(-1, 0, 0).applyQuaternion(out.q); assert.ok(deck.y > 0.999); assert.ok(Math.abs(out.P.y + thick / 2 - y - C.draft) < 1e-6);
});

it('the rental boards stand edge on in their rack, so he draws one straight out and puts it back the same way with no turn between its neighbours', () => {
  const s = read('js/lacoast.js'), ry = +/const LA_RENTAL_RY = ([^;]+);/.exec(s)[1].replace('Math.PI', Math.PI), xs = /\[([\d., ]+)\]\.forEach\(x => slots\.push\(\{ kind: 'surfboard', id: 'ps-rental'/.exec(s)[1].split(',').map(Number);
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, Math.PI / 2, 'YXZ')), across = new THREE.Vector3(0, 0, 1).transformDirection(m), face = new THREE.Vector3(0, 1, 0).transformDirection(m);
  assert.ok(Math.abs(across.z) > 0.999 && Math.abs(face.x) > 0.999, `${across.toArray()} ${face.toArray()}`);   // (its width in and out of the rack, its faces to its neighbours)
  assert.ok(face.x > 0, 'the deck the way he holds it, or it rolls over in his hands');
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] - 0.24 > 0.7, 'room for his hand and forearm between two');
  const back = read('js/lahollywood.js'), f = back.slice(back.indexOf('function laStockReturn('), back.indexOf('function laGarmentSlotFor('));
  assert.match(f, /slot\.kind === 'boogie' \|\| slot\.kind === 'surfboard'/); assert.match(f, /D\.stood = \{ \.\.\.keloLongStood\(held, keloLongShape\(held\), false, D\.qEnd\), x: 0, z: 0 \}/);
});

it('the board goes nose first: what he lies down on leads with the end that was ahead of him, not with its fins', () => {
  const s = read('js/lacoast.js'), f = s.slice(s.indexOf('function laBoardAfloat()'), s.indexOf('function laBoardBeside(')), line = /const ends = [^\n]+/.exec(f)[0];
  const at = (yaw, flip) => { const him = new THREE.Group(), b = new THREE.Group(); him.position.set(5, 0, 3); him.rotation.y = yaw; him.updateMatrixWorld(true); him.add(b); b.rotation.y = flip; b.updateMatrixWorld(true);
    const r = new Function('S', 'b', 'keloGroup', line + 'return { nose, tail };')({ len: 4, pt: d => new THREE.Vector3(0.6, 0, d - 2) }, b, him); return him.worldToLocal(r.nose.clone()).z - him.worldToLocal(r.tail.clone()).z; };
  for (const yaw of [0, 1.5, -2.6]) for (const flip of [0, Math.PI]) assert.ok(at(yaw, flip) > 3.9, `${yaw} ${flip}: ${at(yaw, flip)}`);
});

it('a thick forearm keeps its room beside the board until it stands before him, and wings fold while it is under his arm', () => {
  const s = read('js/longtools.js'), f = new Function('smoothstep', /const keloLongCuffed = [^\n]+/.exec(s)[0] + 'return keloLongCuffed;')(x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); });
  assert.equal(f(true, {}), 1); assert.equal(f(false, { was: 'arm', fade: 0.6 }), 1); assert.equal(f(false, { was: 'arm', fade: 1 }), 0); assert.equal(f(false, { was: 'lie', fade: 0.2 }), 0);
  const k = read('js/skins.js'), full = o => new Function('carriedObject', /function skinArmFull\(\) [^\n]+/.exec(k)[0] + 'return skinArmFull();')(o);
  assert.equal(full(null), false); assert.equal(full({ userData: {} }), false); assert.equal(full({ userData: { underArm: true } }), true); assert.match(k, /near\('tight', [^;]*skinArmFull\(\)/);
});

it('the room a snout needs is never measured down again in the same skin', () => {
  const s = read('js/longtools.js'), a = s.indexOf('const keloLongFrontOf'), body = new THREE.Group(), head = new THREE.Group(), snout = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0.3, 0.6], 3)));
  body.add(head); head.add(snout); const built = { skin: 'ember' }, arm = new THREE.Group(), front = new Function('THREE', 'keloBody', 'keloHead', 'keloLeftArm', 'keloRightArm', 'keloSkinBuilt', s.slice(a, s.indexOf('function keloLongRibs()')) + 'return keloLongFront;')(THREE, body, head, arm, arm, built);
  body.updateMatrixWorld(true); const z = front().z; assert.ok(z > 0.55, z);
  head.rotation.y = 1.5; body.add(new THREE.Group()); body.updateMatrixWorld(true); assert.equal(front().z, z);   // (his head turned aside as he is looked at again)
  built.skin = 'classic'; head.remove(snout); assert.ok(front().z < 0.4);
});
