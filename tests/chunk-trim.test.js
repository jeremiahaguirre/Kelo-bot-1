'use strict';
// A joined chunk (js/chunks.js chunkTrim): when one of its things moves, turns, is hidden, taken away or given another colour only that one leaves the joined shape. What is drawn,
// triangle by triangle, is always what the things themselves would draw, and the rest stays joined.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/chunks.js'), 'utf8');
function world(n = 200, more = '', frames = 200) {
  let clock = 1e5; const ctx = vm.createContext({ THREE: { ...THREE }, console, performance: { now: () => clock }, Float32Array, Uint32Array, Uint16Array, Set, Map, setTimeout: () => 0, tick: n => { clock += n; } }); ctx.window = { addEventListener() {} };
  const remove = THREE.Object3D.prototype.remove;
  vm.runInContext('const keloEveryFrame = () => {}; let scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = { shadowMap: { enabled: true, render() {} } };\n' + src + more + '\nthis.api = { scene, camera, chunkMap, chunkInit, chunkFrame, LOOSE: CHUNK_LOOSE };', ctx);
  const w = ctx.api; w.off = ctx.off; w.done = () => { THREE.Object3D.prototype.remove = remove; }; w.camera.position.set(16, 20, 90); w.camera.lookAt(16, 0, 16); w.camera.updateMatrixWorld();
  const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(0.5, 6, 4).toNonIndexed(), mats = [0, 1, 2].map(i => new THREE.MeshStandardMaterial({ color: 0x204060 + i * 0x331100 })); w.mats = mats; w.things = [];
  w.shed = new THREE.Group(); w.shed.position.set(16, 0, 16);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(i % 5 ? box : ball, mats[i % 3]); m.position.set(1 + (i * 7) % 29, 0.5 + Math.floor(i / 29), 2 + (i * 11) % 27); m.rotation.y = i; if (i % 13 === 0) m.scale.x = -1; if (i % 9 === 0) { m.position.sub(w.shed.position); w.shed.add(m); } else w.scene.add(m); w.things.push(m); }
  w.scene.add(w.shed); w.scene.updateMatrixWorld(true);
  w.go = (frames = 40, ms = 50) => { for (let i = 0; i < frames; i++) { clock += ms; w.scene.updateMatrixWorld(); w.chunkFrame(clock); } }; w.joined = () => [...w.chunkMap.values()].filter(c => c.proxy && c.proxyOn).reduce((s, c) => s + c.proxyParts, 0);
  w.drawn = off => { ctx.window.KELO_CHUNKS_OFF = off; const T = [], v = new THREE.Vector3(); let draws = 0; const walk = o => { if (!o.visible || (off && o.name === 'chunkProxies')) return; if (o.isMesh && o.layers.test(w.camera.layers)) { draws++; const g = o.geometry, p = g.attributes.position, I = g.index, flip = o.matrixWorld.determinant() < 0; for (let i = 0, m = I ? I.count : p.count; i < m; i += 3) { let q = [0, 1, 2].map(k => { v.fromBufferAttribute(p, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z].map(x => (Math.round(x * 1000) / 1000 + 0).toFixed(3)).join(); }); if (q[0] === q[1] && q[1] === q[2]) continue; if (flip) q = [q[0], q[2], q[1]]; while (q[0] > q[1] || q[0] > q[2]) q.push(q.shift()); T.push(o.material.id + ':' + q.join(';')); } } o.children.forEach(walk); }; walk(w.scene); ctx.window.KELO_CHUNKS_OFF = false; return { T: T.sort(), draws }; };
  w.same = what => { const a = w.drawn(false), b = w.drawn(true); assert.deepEqual(a.T, b.T, what); return a.draws; };
  w.chunkInit(); w.go(frames); return w;
}
it('one thing changed after another: the rest stays joined, and what is drawn is what they would draw by themselves', () => {
  const w = world(); try {
    const all = w.joined(); assert.ok(all >= 190, 'joined ' + all); const few = w.same('at first'); let n = 0; const now = (what, out) => { w.go(8); w.same(what); n += out; assert.equal(w.joined(), all - n, what); assert.ok(w.drawn(false).draws <= few + n + 1, what); };
    w.things[1].visible = false; now('hidden', 1); w.things[1].visible = true; now('shown again', 0);
    w.things[2].position.x += 0.3; now('moved', 1); w.things[3].rotation.y += 1; now('turned', 1); w.things[4].material = w.mats[0]; now('painted', 1); w.scene.remove(w.things[5]); now('taken away', 1);
    const inShed = w.shed.children.length; w.shed.visible = false; now('all of a shed out of sight', inShed); w.shed.visible = true; now('and back', 0);
    const m = new THREE.Mesh(w.things[1].geometry, w.mats[1]); m.position.set(9, 3, 9); w.scene.add(m); w.scene.updateMatrixWorld(true); w.go(60); w.same('one more'); assert.equal(w.joined(), all - n, 'one more');
  } finally { w.done(); }
});
it('so many changed that joining anew is worth it: it is, and they are in it again', () => {
  const w = world(); try { const all = w.joined(); for (let i = 1; i < 90; i++) if (i % 9) w.things[i].position.y += 0.25; w.go(8); w.same('apart'); assert.ok(w.joined() < all - w.LOOSE); w.go(900); w.same('joined anew'); assert.ok(w.joined() >= 190, 'joined ' + w.joined()); } finally { w.done(); }
});
it('at random, a hundred changes in each of 12 worlds', () => {
  for (let seed = 1; seed <= 12; seed++) { const w = world(120); let s = seed * 7919; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; try {
    for (let k = 0; k < 100; k++) { const o = w.things[Math.floor(R() * w.things.length)], q = R(); if (q < 0.3) o.visible = !o.visible; else if (q < 0.5) o.position.z += 0.2; else if (q < 0.6) o.material = w.mats[Math.floor(R() * 3)]; else if (q < 0.7) o.scale.y *= 1.1; else if (q < 0.75) w.shed.visible = !w.shed.visible; else if (q < 0.85) { if (o.parent) o.parent.remove(o); else w.scene.add(o); } else if (q < 0.95) o.castShadow = !o.castShadow; w.go(R() < 0.1 ? 150 : 12); w.same('seed ' + seed + ' change ' + k); }
  } finally { w.done(); } }
});
// (the clock stands while a frame runs, so a chunk would be joined in one: here every step of the joining takes a millisecond, two a frame)
const slowly = `{ const f = chunkProxySteps; chunkProxySteps = function* (...q) { const g = f(...q); for (;;) { const r = g.next(); tick(1); if (r.done) return r.value; yield; } }; }`;
it('something in it that never stops turning: the rest is joined all the same, over many frames', () => {
  const w = world(200, slowly); try {
    const g = w.things[4]; w.go(200); const all = w.joined(); w.scene.children.slice(0, 80).forEach(o => { if (o.isMesh && o !== g) o.position.y += 0.1; });
    for (let i = 0; i < 1200; i++) { g.rotation.y += 0.1; w.go(1, 16); } w.same('it turns'); assert.ok(w.joined() >= all - 2, `joined ${w.joined()} of ${all}`);
  } finally { w.done(); }
});
it('hidden or moved while the others are being joined, a hundred at random', () => {
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 100; k++) { const w = world(60, slowly, Math.floor(R() * 110)); try { const o = w.things[Math.floor(R() * 60)]; if (R() < 0.5) o.visible = false; else o.position.y += 1; w.go(12); w.same('round ' + k); } finally { w.done(); } }
});
it('a join is not called off for ever by a thing that never stands still', () => {
  const w = world(200, slowly + ` { const d = chunkJobDrop; chunkJobDrop = () => { off.n++; d(); }; } const off = { n: 0 }; this.off = off;`); try {
    const g = w.things[4]; w.go(200); w.scene.children.slice(0, 80).forEach(o => { if (o.isMesh && o !== g) o.position.y += 0.1; });
    for (let i = 0; i < 300; i++) { g.rotation.y += 0.1; w.go(1, 16); }
    w.off.n = 0; for (let i = 0; i < 900; i++) { g.rotation.y += 0.1; w.go(1, 16); } assert.equal(w.off.n, 0, 'called off ' + w.off.n + ' times');
  } finally { w.done(); }
});
it('put elsewhere or turned: out of the joined shape in the same frame, before it is drawn (chunkMovedWatch)', () => {
  const w = world(200, '; this.off = () => chunkMovedWatch();'); w.watch = w.off; try {
    const all = w.joined(); w.watch(); let n = 0; const now = what => { n++; w.scene.updateMatrixWorld(); w.watch(); w.same(what); assert.equal(w.joined(), all - n, what); };
    w.things[2].position.x += 3; now('put elsewhere'); w.things[3].rotation.y += 1; now('turned'); w.things[4].position.y += 0.1; now('lifted a little');
    w.watch(); assert.equal(w.joined(), all - n, 'nothing moved, nothing goes');
    const inShed = w.shed.children.length; w.shed.position.x += 2; n += inShed - 1; now('a whole shed'); w.go(60); w.same('and later');
  } finally { w.done(); }
});
