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
