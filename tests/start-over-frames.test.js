'use strict';
// What was made in one frame in the first seconds is made a piece a frame (js/surfaces.js, js/surfacedetail.js, js/chunks.js): the same comes out, however it is cut up,
// and whoever asks in the middle of it has it at once.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const canvas = () => { let at = null; return { width: 0, height: 0, getContext() { const c = this; return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData(i) { at = i; c.pixels = i.data; }, drawImage(o) { at = { data: o.pixels.slice() }; }, getImageData: () => at }; } }; };
function drawn() {
  let clock = 0; const S = read('surfaces.js'), a = S.indexOf('const surfaceDrawnTex = {}'), D = read('surfacedetail.js'), b = D.indexOf('const surfNormalByImage'), e = D.indexOf('// Turn a finished material');
  const ctx = vm.createContext({ THREE, document: { createElement: canvas }, performance: { now: () => (clock += 0.7) }, Float32Array, Uint8ClampedArray, Math, Map, WeakMap });
  vm.runInContext(S.slice(a, S.indexOf('// A photo set, loaded once', a)) + D.slice(b, e) + '\nthis.api = { surfaceDrawn, surfaceDrawnWork, surfNormalFor, surfNormalAhead };', ctx); return ctx.api;
}
it('a drawn surface and its relief: the same picture in slices as in one go, and asked for half way', () => {
  for (const kind of ['cast', 'wood', 'spangle', 'straw', 'brushed']) {
    const whole = drawn().surfaceDrawn(kind), A = drawn(), B = drawn(); let n = 0; while (!A.surfaceDrawnWork(kind, 3)) n++;
    assert.ok(n > 3, `${kind} in ${n} frames`); B.surfaceDrawnWork(kind, 3); B.surfaceDrawnWork(kind, 3);
    for (const [how, x] of [['in slices', A.surfaceDrawn(kind)], ['half way', B.surfaceDrawn(kind)]]) { assert.equal(x.mean, whole.mean, kind + ' ' + how); assert.deepEqual(x.map.image.pixels, whole.map.image.pixels, kind + ' ' + how); }
    if (kind !== 'cast') continue;
    const W = drawn(), one = W.surfNormalFor(W.surfaceDrawn(kind).map), t = A.surfaceDrawn(kind).map; n = 0; while (!A.surfNormalAhead(t, 3)) n++; assert.ok(n > 1, 'relief in ' + n);
    assert.deepEqual(A.surfNormalFor(t).image.pixels, one.image.pixels); const u = B.surfaceDrawn(kind).map; B.surfNormalAhead(u, 3); assert.deepEqual(B.surfNormalFor(u).image.pixels, one.image.pixels);
  }
});
it('the chunks looked through a little a frame: each thing in the chunk it would be in, and none is hidden meanwhile', () => {
  const make = () => {
    let clock = 1e5, cost = 0; const box = THREE.Box3.prototype.setFromObject; class Box extends THREE.Box3 { setFromObject(o) { clock += cost; return box.call(this, o); } }
    const ctx = vm.createContext({ THREE: { ...THREE, Box3: Box }, console, performance: { now: () => clock }, Float32Array, Uint32Array, Uint16Array, Set, Map, setTimeout: () => 0 }); ctx.window = { addEventListener() {} };
    const remove = THREE.Object3D.prototype.remove;
    vm.runInContext('const keloEveryFrame = () => {}; let scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = { shadowMap: { enabled: true, render() {} } };\n' + read('chunks.js') + '\nthis.api = { scene, camera, chunkMap, chunkInit, chunkFrame, chunkEntries, ready: () => chunkReady, MS: CHUNK_SCAN_MS };', ctx);
    THREE.Object3D.prototype.remove = remove; const w = ctx.api; w.cost = c => { cost = c; }; w.go = () => { clock += 16; w.scene.updateMatrixWorld(); w.chunkFrame(clock); }; w.camera.position.set(0, 20, 90); w.camera.updateMatrixWorld(); w.things = [];
    const g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.MeshStandardMaterial(), wide = new THREE.Group(), deep = new THREE.Group(); wide.add(deep); w.scene.add(wide);
    for (let i = 0; i < 90; i++) { const o = new THREE.Mesh(g, m); o.name = 't' + i; o.position.set((i * 37) % 200 - 100, 0, (i * 53) % 160 - 80); (i % 3 ? i % 3 === 1 ? wide : deep : w.scene).add(o); w.things.push(o); }
    w.scene.updateMatrixWorld(true); return w;
  };
  const where = w => w.chunkEntries.map(e => e.obj.name + ' ' + e.chunk.key).sort(), a = make(), b = make(); a.chunkInit(); b.cost(1); b.chunkInit(b.MS); let n = 0;
  while (!b.ready()) { assert.ok(b.things.every(o => o.layers.test(b.camera.layers)), 'one is hidden in frame ' + n); const had = b.chunkEntries.length; b.go(); assert.ok(b.chunkEntries.length - had <= b.MS + 1); if (++n > 200) break; }
  assert.ok(n > 10, 'frames ' + n); assert.equal(where(a).length, 90); assert.equal(where(b).join(), where(a).join());
});
