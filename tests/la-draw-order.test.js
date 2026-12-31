'use strict';
// LA's order of drawing (js/lamap.js laDrawOrder, laGroundTiles, BUG-790): big things after small ones, as long as they are solid, and the
// ground in tiles that hold every face of it once.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return src.slice(a, b); };
async function world() {
  const THREE = await import('three'), ctx = vm.createContext({ THREE, console, Math, camera: new THREE.PerspectiveCamera() }), map = read('js/lamap.js');
  vm.runInContext(read('js/laland.js').match(/class LaUndrawn [^\n]*/)[0] + '\n' + cut(map, 'const LA_ORDER = ', '// What is joined over half the town') + '\n' + cut(map, 'const LA_GROUND_TILES', 'function* laBuildGround'), ctx);
  return { THREE, run: c => vm.runInContext(c, ctx) };
}
it('a street is drawn after a chair, the wider the later; clear or fading things keep their place', async () => {
  const { run } = await world();
  const r = JSON.parse(run(`(() => {
    const W = { group: new THREE.Group() }, box = (w, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 1), m || new THREE.MeshStandardMaterial()); W.group.add(o); return o; };
    const chair = box(1), street = box(300), wall = box(100), glass = box(300, new THREE.MeshStandardMaterial({ transparent: true })), own = box(300); own.renderOrder = 7;
    const n = laDrawOrder(W), a = [chair, street, wall, glass, own].map(o => o.renderOrder), m = street.material, call = f => street[f](null, null, null, street.geometry, m);
    call('onBeforeRender'); const less = m.depthFunc; call('onAfterRender'); const back = m.depthFunc;
    const fade = m.clone(); fade.transparent = true; street.material = fade; const faded = street.renderOrder; street.material = m; const again = street.renderOrder; street.renderOrder = 3;
    return JSON.stringify({ n, a, less: less === THREE.LessDepth, back: back === THREE.LessEqualDepth, faded, again, told: street.renderOrder, twice: laDrawOrder(W) }); })()`));
  assert.equal(r.n, 2); assert.equal(r.a[0], 0); assert.ok(r.a[1] > r.a[2] && r.a[2] > 1e4 && r.a[1] < 5e4); assert.equal(r.a[3], 0); assert.equal(r.a[4], 7);
  assert.ok(r.less && r.back); assert.equal(r.faded, 0); assert.equal(r.again, r.a[1]); assert.equal(r.told, 3); assert.equal(r.twice, 0);
});
it('the ground tiles hold every face once, share its points, and the whole stays for rays only', async () => {
  const { run } = await world();
  const r = JSON.parse(run(`(() => {
    const W = { group: new THREE.Group() }, g = new THREE.PlaneGeometry(400, 300, 40, 30).rotateX(-Math.PI / 2), whole = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); whole.renderOrder = 1e5; W.group.add(whole);
    laGroundTiles(W, whole); const tiles = W.group.children.filter(o => o !== whole), key = (ix, i) => [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)].join(), all = new Set(), got = [];
    for (let i = 0; i < g.index.count; i += 3) all.add(key(g.index, i)); tiles.forEach(t => { for (let i = 0; i < t.geometry.index.count; i += 3) got.push(key(t.geometry.index, i)); });
    const ray = new THREE.Raycaster(new THREE.Vector3(3, 50, 4), new THREE.Vector3(0, -1, 0)); camera.layers.set(0);
    return JSON.stringify({ n: tiles.length, all: all.size, got: got.length, same: got.every(k => all.has(k)) && new Set(got).size === all.size, shared: tiles.every(t => t.geometry.attributes.position === g.attributes.position && t.renderOrder === 1e5),
      hits: ray.intersectObjects(W.group.children).map(h => h.object === whole), drawn: whole.layers.test(camera.layers), small: tiles.every(t => t.geometry.boundingSphere.radius < 90) }); })()`));
  assert.deepEqual(r, { n: 16, all: 2400, got: 2400, same: true, shared: true, hits: [true], drawn: false, small: true });
});
