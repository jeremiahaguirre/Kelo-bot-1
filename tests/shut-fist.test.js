// A hand sent to a tool shuts round its handle, the weld is on the vehicle's own metal and not on a tire, lemons are pressed one by one (BUG-744)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const cut = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, head); return src.slice(i, src.indexOf('\n    }', i) + 6); };
test('each hand gets its own grip, also when the two change sides', () => {
  const make = (keloReach, carriedObject) => new Function('keloReach', 'carriedObject', 'keloGripNow', cut(read('js/kelo-ik.js'), 'function keloGripsOf(') + 'return p => { keloGripsOf(p); return keloGripNow; };')(keloReach, carriedObject, {});
  const fn = () => {}, p = { l: {}, r: {}, gl: 0.9, gr: 0.1, al: 'x' };
  assert.deepEqual(make({ fn, swapFn: fn, swap: false, held: true, grip: null }, null)(p), { l: 0.9, r: 0.1, al: 'x', ar: null, nl: null, nr: null });
  assert.deepEqual(make({ fn, swapFn: fn, swap: true, held: true, grip: null }, null)(p), { l: 0.1, r: 0.9, al: null, ar: 'x', nl: null, nr: null });
  assert.deepEqual(make({ fn, swapFn: fn, swap: true, held: true, grip: null }, null)({ ...p, own: true }), { l: 0.9, r: 0.1, al: 'x', ar: null, nl: null, nr: null });
  assert.equal(make({ fn, held: true, grip: null }, { userData: { fist: {} } })({ l: {}, r: {} }).r, 0.88);
  assert.equal(make({ fn, held: true, grip: null }, null)({ l: {}, r: {} }).r, null);
});
test('the saw: a fist round its handle, the other hand flat on the board', () => {
  const src = read('js/woodtools.js'), i = src.indexOf('const WOOD_GRIPS'), f = new Function('THREE', src.slice(i, src.indexOf('\n    }', i) + 6) + 'return woodToolGrips;')(THREE), t = new THREE.Group(); t.rotation.z = Math.PI / 2; t.updateMatrixWorld(true); t.userData = { handTool: 'saw', grips: { r: {} } };
  const o = f(t, {}); assert.ok(o.gl > 0.8 && o.gr < 0.2 && o.ar === null && o.nr.y === 1); assert.ok(Math.abs(o.al.x + 1) < 1e-6);
});
test('the crack is on the body of the vehicle, never on its wheel', () => {
  const veh = new THREE.Group(), box = (n, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); const g = new THREE.Group(); g.name = n; g.add(m); veh.add(g); };
  box('vglb:wheel_FL', -1.3, 1.1, 0, 0.4, 1.3, 1.3); box('vglb:body', 0, 1.4, 0.8, 2.2, 0.8, 5); veh.updateMatrixWorld(true);
  const f = new Function('THREE', 'garageTripVehicle', 'vehicleMeshes', 'keloGroup', 'indoorTrip', cut(read('js/garage.js'), 'function garageFramePoint(') + 'return garageFramePoint;')(THREE, () => ({ id: 1 }), { 1: veh }, { position: new THREE.Vector3(-3, 0, 0) }, { pos: { y: 0 } })();
  assert.ok(f, 'a place found'); const p = f(); assert.equal(f(), p); assert.ok(Math.abs(p.x + 1.1) < 1e-6 && p.y >= 0.95 && p.y <= 1.56 && Math.abs(p.z) > 0.6);
});
test('on a truck he welds the frame\'s own plate, not the tank beside it, and up along its edge', () => {
  const veh = new THREE.Group(), box = (n, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ name: n })); m.position.set(x, y, z); veh.add(m); };
  box('steel', -0.9, 1.2, 0, 0.8, 0.8, 2); box('frame_dark', -0.9, 1.3, 0.531, 1.1, 1, 0.026); veh.updateMatrixWorld(true);
  const p = new Function('THREE', 'garageTripVehicle', 'vehicleMeshes', 'keloGroup', 'indoorTrip', cut(read('js/garage.js'), 'function garageFramePoint(') + 'return garageFramePoint;')(THREE, () => ({ id: 1 }), { 1: veh }, { position: new THREE.Vector3(-3, 0, 0) }, { pos: { y: 0 } })()();
  assert.ok(Math.abs(p.z - 0.531) < 0.014 && Math.abs(p.x + 1.45) < 1e-6 && p.upright, JSON.stringify(p)); assert.ok(p.y > 1 && p.y < 1.5);
});
test('a flat hand: its palm on the face, its back the way the face looks', () => {
  const s = read('js/kelo-ik.js'), a = s.indexOf('const _igQ ='), b = s.indexOf('// How far a hand is from the point p'), c = s.indexOf('const _ikD ='), d = s.indexOf('// --- Every frame, from finishKeloPose');
  const f = new Function('THREE', `const KELO_PALM = 0.055, KELO_UPPER_ARM = 0.33, KELO_FOREARM = 0.33, _ikMb = new THREE.Matrix4(), _ikPole = new THREE.Vector3(0.55, -0.35, -1); ${s.slice(c, d)} ${s.slice(a, b)} return (u, ...q) => { _ikPole.x = u * 0.55; keloFistRound(...q); };`)(THREE);
  for (const u of [-1, 1]) { const sh = new THREE.Group(), el = new THREE.Group(), h = new THREE.Group(), T = new THREE.Vector3(u * 0.3, 0.08, 0.42); sh.position.set(u * 0.23, 0.3, 0); el.position.y = h.position.y = -0.33; h.userData.side = u; sh.add(el); el.add(h);
    f(u, sh, el, h, T, new THREE.Vector3(0, 1, 0), 1, true); sh.updateMatrixWorld(true); assert.ok(new THREE.Vector3(u, 0, 0).transformDirection(h.matrixWorld).y > 0.98, 'its back up'); assert.ok(h.localToWorld(new THREE.Vector3(-u * 0.022, -0.055, 0)).distanceTo(T) < 0.02, String(h.localToWorld(new THREE.Vector3(-u * 0.022, -0.055, 0)).distanceTo(T))); }
});
test('the lemon and the knife are of real size, and what is counted goes in one by one', () => {
  const b = fs.readFileSync(path.join(root, 'assets/models/items/lemon-press.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const size = n => { const lo = [9, 9, 9], hi = [-9, -9, -9]; j.meshes[j.nodes.find(q => q.name === n).mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } }); return hi.map((v, i) => v - lo[i]); };
  assert.ok(Math.abs(size('lemon')[0] - 0.058) < 0.002 && Math.abs(size('knife')[0] - 0.2) < 0.005 && Math.abs(size('half')[0] - 0.058) < 0.002);
  const src = read('js/pastimes.js'), re = n => new Function('return ' + new RegExp(n + ' = (/.*?/)[,;]').exec(src)[1])(), one = q => re('STOVE_PIECES').test(q) && !re('STOVE_NOT_PIECES').test(q);
  for (const q of ['a bag of lemons', 'an onion', 'a bag of tomatoes']) assert.ok(one(q), q); for (const q of ['a can of tomatoes', 'orange juice', 'a bag of sugar', 'a loaf of bread']) assert.ok(!one(q), q);
});
test('a hand is there by its palm, by the hollow of its fist, or by the handle it closed on; every step that waits for his hands asks so', () => {
  const src = read('js/kelo-ik.js'), i = src.indexOf('const _poP'), f = new Function('THREE', 'KELO_PALM', src.slice(i, src.indexOf('\n    }', i) + 6) + 'return keloPalmOff;')(THREE, 0.055), h = new THREE.Group(), P = (x, y, z) => new THREE.Vector3(x, y, z);
  h.position.set(1, 2, 3); h.userData.side = 1; assert.equal(f(h, null), 0); assert.ok(f(h, P(1, 1.945, 3)) < 1e-6); assert.ok(f(h, P(0.964, 1.933, 3)) < 1e-6); assert.ok(f(h, P(1, 2, 3.2)) > 0.19);
  h.userData.palmShift = P(0, 0, 0.07); assert.ok(f(h, P(1, 1.945, 2.93)) < 1e-6);
  for (const [file, head] of [['js/woodshop.js', 'async function woodHandsOn('], ['js/cnc.js', 'async function routerHandsOn('], ['js/benchtools.js', 'async function benchHandsOn('], ['js/oilchange.js', 'async function oilHandsThere('], ['js/fuelhose.js', 'async function fuelHandThere('], ['js/glassstudio.js', 'R.on = () =>']]) { const s = read(file), k = s.indexOf(head); assert.ok(k > 0 && /keloPalmOff/.test(s.slice(k, k + 1100)), file); }
});
test('an easel is stood on its legs, a shovel laid down; a thing waits for hands still on their way to it', () => {
  const src = read('js/kelo-handoff.js'), f = new Function('KELO_HANDOFF', cut(src, 'function keloHandoffComing(') + src.match(/function keloHandoffStands\(.*\n/)[0] + `let _hoReach = { w: 1, l: 1, r: 1 }, keloLeftHand = 0, keloRightHand = 0, off = 0; const keloPalmOff = () => off; return { stands: keloHandoffStands, coming: (U, d) => { off = d; return keloHandoffComing(U); } };`)({ tall: 1.2 });
  assert.ok(f.stands({ hoW: 1.1 }, 2.6)); assert.ok(!f.stands({ hoW: 0.35 }, 2.3)); assert.ok(!f.stands({ hoW: 0.3 }, 0.9));
  const U = {}; assert.ok(f.coming(U, 0.3) && f.coming(U, 0.2)); assert.ok(!f.coming(U, 0.2)); assert.ok(!f.coming({}, 0.05));
});
test('the form sides: every one of the four from the stack in turn, the one by the barrow last', () => { const s = read('js/shopmaker.js'), o = new Function('return ' + /const CAST_ORDER = (\[.*?\])/.exec(s)[1])(); assert.deepEqual([...o].sort(), [0, 1, 2, 3]); assert.equal(o[3], 1); });
