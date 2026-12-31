'use strict';
// Trying clothes on in LA: in his fists from the hanger onto him, the hanger on a hook that is to be seen; the log he sits on at the fire
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fn = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n    }\n', i) + 6); };
const glb = f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/items', f)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); const lo = [9, 9, 9], hi = [-9, -9, -9]; j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], a.max[i]); }); })); return { lo, hi, mats: j.materials.map(m => m.name) }; };

// a small world for laGarmentMove: him, his body, a hanger on its hook before him, a tee
const world = () => {
  const src = read('js/lashops.js'), group = new THREE.Group(), body = new THREE.Group(), hanger = new THREE.Group(), tee = new THREE.Group(), looks = [], S = { t: 0, reach: null, swaps: 0 };
  group.rotation.y = -Math.PI / 2; group.add(body); body.position.y = 1; hanger.position.set(-0.6, 2.1, 0); hanger.rotation.y = Math.PI / 2; hanger.add(tee);
  tee.add(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.9, 0.03, 12, 12, 1).translate(0, -0.62, 0)));
  const worn = new THREE.Group(); worn.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.6, 12).translate(0, 0.32, 0)));
  const laDressed = { extra: [] }, keloReach = { walk: false };
  const laWait = async ms => { for (let k = 0; k < Math.ceil(ms / 50); k++) { S.t += 50; if (S.reach) { const h = S.reach(); looks.push({ on: tee.visible, l: h.l.clone(), r: h.r.clone(), inHis: tee.parent === group, tee: tee.getWorldPosition(new THREE.Vector3()) }); } } };
  const M = new Function('THREE', 'keloGroup', 'keloBody', 'keloLeftElbow', 'keloRightElbow', 'laDressed', 'keloReach', 'setKeloReach', 'clearKeloReach', 'keloClock', 'laWait',
    [fn(src, 'laGarmentShoulders'), fn(src, 'laEase'), fn(src, 'laTopPull'), fn(src, 'laTopHem'), src.match(/const LA_HELD_OUT = .*/)[0], fn(src, 'laGarmentMove')].join('\n') + '; return { laGarmentMove, laTopPull };')(
    THREE, group, body, null, null, laDressed, keloReach, f => { S.reach = f; }, () => { S.reach = null; }, () => { const a = S.t; return () => S.t - a; }, laWait);
  const wear = on => () => { S.swaps++; laDressed.extra = on ? [[body, worn]] : []; if (on) body.add(worn); else body.remove(worn); };
  return { ...M, S, group, body, hanger, tee, worn, looks, keloReach, wear };
};
test('a top goes from its hanger onto him in his fists, and back the same way round', async () => {
  const W = world(); let stepped = 0;
  const near = L => L.filter(q => q.on).forEach(q => assert.ok(q.l.distanceTo(q.r) > 0.2 && Math.abs(q.l.y - q.r.y) < 0.05, 'a fist at either shoulder'));
  await W.laGarmentMove(W.tee, W.hanger, true, W.wear(true), async () => { stepped++; });
  assert.equal(stepped, 1); assert.equal(W.S.swaps, 1); assert.equal(W.tee.visible, false); assert.ok(W.looks.some(q => q.inHis), 'it goes with him'); near(W.looks);
  assert.ok(Math.abs(W.worn.scale.y - 1) < 1e-6 && Math.abs(W.worn.position.y) < 1e-6, 'pulled all the way down'); assert.equal(W.keloReach.walk, false); assert.equal(W.S.reach, null);
  // (no moment when it is on neither: the one he holds goes in the same step as the one he wears comes)
  assert.ok(W.looks.every(q => q.on || W.body.children.includes(W.worn)));
  W.looks.length = 0; await W.laGarmentMove(W.tee, W.hanger, false, W.wear(false), async () => { stepped++; });
  near(W.looks); assert.equal(W.tee.visible, true); assert.equal(W.tee.parent, W.hanger); assert.ok(W.tee.position.length() < 1e-9 && W.tee.scale.x === 1);
  for (let i = 1; i < W.looks.length; i++) if (W.looks[i].on && W.looks[i - 1].on) assert.ok(W.looks[i].tee.distanceTo(W.looks[i - 1].tee) < 0.12, 'no jump');
});
test('called away in the middle of it nothing stays in the air', async () => {
  const W = world(); await assert.rejects(W.laGarmentMove(W.tee, W.hanger, true, W.wear(true), async () => { throw new Error('called home'); }));
  assert.equal(W.tee.parent, W.hanger); assert.equal(W.S.reach, null); assert.equal(W.keloReach.walk, false);
});
test('the booth hook: its arm ends where the hanger rests, 5 cm out of the wall, in brass', () => {
  const g = glb('coat-hook.glb'); assert.ok(Math.abs(g.lo[2] + 0.05) < 0.001, 'the plate on the wall, 5 cm behind: ' + g.lo[2]); assert.ok(g.hi[1] > 0.02, 'turned up, the hanger cannot slide off');
  assert.match(read('js/lahollywood.js'), /laItemGlb\('coat-hook\.glb'\)[\s\S]{0,400}m\.position\.set\(hook\.x, hook\.y, hook\.z\)[\s\S]{0,300}inner\.add\(m\)/);
  assert.doesNotMatch(read('js/lahollywood.js'), /peg\.parent !== inner/, 'the walls are joined before it comes: a stand-in is no longer there to be changed for it');
});
test('the campfire log: real size, bark, rings and a worn top as high as he sits', () => {
  const g = glb('campfire-log.glb'), src = read('js/pastimes.js'), r = +src.match(/PASTIME_LOG = \{ r: ([\d.]+)/)[1], top = (g.hi[1] - g.lo[1]) * 1.6;
  assert.ok(Math.abs(top - (2 * r - 0.02)) < 0.01, `he sits at ${2 * r - 0.02}, its top is ${top}`); assert.ok(Math.abs((g.hi[0] - g.lo[0]) * 1.6 - 1.25) < 0.02);
  for (const m of ['bark', 'worn', 'end', 'ring']) assert.ok(g.mats.includes(m), m);
});
test('a crate by its hand hole: his hand outside it, his fingers in through it and up, the same for either hand', () => {
  const src = read('js/kelo-ik.js'), f = new Function('THREE', src.match(/const _hkIn = .*/)[0] + fn(src, 'keloHookHand') + '; return keloHookHand;')(THREE), bar = new THREE.Vector3(0, 0, 1), a = +read('js/kelo-handoff.js').match(/_hoBar\.hook = ([\d.]+)/)[1];
  for (const u of [-1, 1]) {
    const T = new THREE.Vector3(0.3 * u, 0.4, 0.6), q = f(a, u, T, bar, new THREE.Quaternion()), to = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q);
    const down = to(0, -1, 0), palm = to(-u, 0, 0), along = to(0, 0, 1);   // (his fingers' way, the way his palm looks, his fingers side by side)
    assert.ok(down.x * u < -0.5 && down.y < -0.5, 'in under the bar and down: ' + down.toArray()); assert.ok(palm.y > 0.5 && palm.x * u < -0.5, 'the palm up and in: ' + palm.toArray());
    assert.ok(Math.abs(Math.abs(along.z) - 1) < 1e-6, 'along the bar'); assert.ok(Math.abs(q.length() - 1) < 1e-6);
  }
});
test('what hangs with its thick side to him is taken by its own edges, as deep as they lie', () => {
  // (a skateboard on the wall: the board 20 cm wide at the back, the wheels before it, narrower)
  const src = read('js/kelo-handoff.js'), board = new THREE.Group(), add = (w, h, d, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.z = z; board.add(m); }; add(0.32, 1.28, 0.03, 0.1); add(0.2, 0.08, 0.1, 0.0);
  const L = new THREE.Vector3(-0.16, 0, 0), R = new THREE.Vector3(0.16, 0, 0), M = new THREE.Vector3(0, 0, 0), box = new THREE.Box3(), i = src.indexOf('const _hoRay = '), code = src.slice(i, src.indexOf('\n', i)) + fn(src, 'keloHandoffEdges');
  const f = new Function('THREE', '_hoBox', '_hoW', '_hoL', '_hoR', 'smoothstep', code + '; return keloHandoffEdges;')(THREE, box, M, L, R, k => k * k * (3 - 2 * k)), U = { k: 0 };
  f(board, U, 1, 0); assert.ok(Math.abs(L.z - 0.1) < 0.03 && Math.abs(R.z - 0.1) < 0.03, `as deep as the board: ${L.z}, ${R.z}`); assert.ok(Math.abs(L.x + 0.16) < 0.01 && Math.abs(R.x - 0.16) < 0.01);
  const L2 = L.clone(); L.set(-0.3, 0, 0); U.k = 1; f(board, U, 1, 0); assert.ok(L.x === -0.3 && !L.equals(L2), 'carried, his palms are where he carries it by');
});
test('a bowl in his hands stays in them till it stands on the table', () => {
  const src = fn(read('js/latrip.js'), 'laTableSeat'); assert.match(src, /const has = [^\n]*eatOut\.dish;\n\s*if \(!has\) setKeloReach\(reach/); assert.match(src, /placed: done[\s\S]*setKeloReach\(reach/, 'then to the table');
});
test('the campfire: one fire for campfire and beach, two draws, nothing drawn while it is out, no lamp of its own', () => {
  const src = read('js/realfire.js'), T = new Proxy(THREE, {}), f = new Function('THREE', 'graphics', 'floorSpots', src + '; return { realFire, realFireFlicker };'), make = detail => f(T, () => ({ normalDetail: detail }), () => null);
  const F = make(true), g = F.realFire(0.2, 0.62), kids = []; g.traverse(o => { if (o.isMesh) kids.push(o); assert.ok(!o.isLight, 'a lamp more has every shader made anew'); });
  assert.equal(kids.length, 2); assert.equal(g.visible, false, 'out till it is lit'); g.userData.burn(1, 10); assert.equal(g.visible, true); assert.equal(kids[0].material.uniforms.steps.value, 14); g.userData.burn(0, 11); assert.equal(g.visible, false);
  const low = make(false).realFire(); low.userData.burn(1, 1); assert.equal(low.children[0].material.uniforms.steps.value, 6, 'fewer looks on Low');
  for (let t = 0; t < 60; t += 0.05) { const b = F.realFireFlicker(t); assert.ok(b > 0.65 && b < 1.25, `never off, never a flash: ${b}`); }
  for (const p of ['js/pastimes.js', 'js/itemuse.js']) { assert.match(read(p), /realFire\(/); assert.doesNotMatch(read(p), /\[0xf97316, 0\.2/, 'the orange cones'); }
  assert.doesNotMatch(read('js/map-realism-30.js'), /bonfireEmbers/, 'its sparks are its own');
  const b = glb('campfire.glb'); for (const m of ['char', 'glow', 'coal', 'ash', 'bark']) assert.ok(b.mats.includes(m), m); assert.ok((b.hi[0] - b.lo[0]) / 2 * 1.6 < 0.85, 'inside the ring he keeps clear of');
});
test('he sits down with his feet where they stand: his ankles stay put, his shins clear of the log', () => {
  const src = read('js/shopmaker.js'), B = read('js/kelo-body.js'), T = +B.match(/KELO_THIGH = KELO_ADULT \? [\d.]+ : ([\d.]+)/)[1], C = +B.match(/KELO_SHIN = KELO_ADULT \? [\d.]+ : ([\d.]+)/)[1];
  const f = new Function('KELO_THIGH', 'KELO_SHIN', fn(src, 'makerPlantLegs') + '; return makerPlantLegs;')(T, C);
  for (const [ahead, under] of [[0, 0.88], [0.1, 0.85], [0.3, 0.7], [0.44, 0.45]]) { const { a, b } = f(ahead, under); assert.ok(Math.abs(T * Math.sin(-a) - C * Math.sin(a + b) - ahead) < 0.01 && Math.abs(T * Math.cos(a) + C * Math.cos(a + b) - under) < 0.01, `${ahead}, ${under}`); assert.ok(b >= -1e-6, 'his knee bends the right way'); }
  // beside it or behind it: round to his place first, never over the seat
  const at = [], state = { botPos: { x: 0.1, z: -0.9 }, botRotY: 0 }, spot = { x: 0, z: 0 }; let seat;
  const mk = new Function('state', 'keloTween', 'makerLaps', 'setKeloReach', 'clearKeloReach', 'keloGroup', 'let makerSeat; ' + fn(src, 'makerSit') + '; return makerSit;')(state, async (ms, g) => { for (let i = 0; i <= ms / 33; i++) { g(Math.min(1, i / (ms / 33))); at.push([Math.hypot(state.botPos.x, state.botPos.z), seat.k]); } g(1); at.push([Math.hypot(state.botPos.x, state.botPos.z), seat.k]); }, () => null, () => {}, () => {}, null);
  seat = mk(spot, 0, 0.62); return seat.move(0, 1).then(() => { assert.ok(at.filter(q => q[1] === 0).every(q => q[0] > 0.45), 'not through the seat'); assert.ok(at[at.length - 1][0] < 1e-9 && at[at.length - 1][1] === 1); });
});
test('the log keeps its whole length clear, and a bench asks for more room than a stool', () => {
  const src = read('js/pastimes.js'), line = src.match(/for \(const k of \[-1, 0, 1\]\) \{ const d = Math\.hypot\(x, z\).*/)[0], L = JSON.parse(src.match(/PASTIME_LOGS = (\[\[.*?\]\]), /)[1]);
  for (const [x, z] of L) {
    const got = new Function('x', 'z', 's', 'PASTIME_LOG', 'const worldObstacles = []; ' + line + '; return worldObstacles;')(x, z, { x: 0, z: 0 }, { r: 0.32, w: 1.25 }); assert.equal(got.length, 3);
    const d = Math.hypot(x, z); for (const q of got) assert.ok(Math.abs((q.x * x + q.z * z) / d - d) < 1e-9, 'in the line of the log, never nearer to the fire'); assert.ok(Math.hypot(got[0].x - got[2].x, got[0].z - got[2].z) + 0.64 > 1.24, 'from end to end');
  }
  assert.match(read('js/shopmaker.js'), /bench\|settle\|sofa\|couch\/i\.test\(name\) \? 0\.85 : 0\.45/);
});
