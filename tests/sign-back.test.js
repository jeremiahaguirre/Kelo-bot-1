'use strict';
// BUG-675: a sign that is seen from behind has a second face: the same words the right way round, or a plain back in the sign's own colour
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const src = (() => { const s = read('latrain.js'), i = s.indexOf('function laSignBack('); return s.slice(i, s.indexOf('// One car. cab', i)); })();
const make = async words => { const THREE = await import('three'), ctx = vm.createContext({ THREE, Array }); vm.runInContext(src + '\nglobalThis.f = laSignBack;', ctx); return { THREE, m: ctx.f(new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), words) }; };
const hit = (THREE, m, x, from) => { m.updateMatrixWorld(true); return new THREE.Raycaster(new THREE.Vector3(x, 0, from), new THREE.Vector3(0, 0, -Math.sign(from))).intersectObject(m)[0]; };

test('words on both sides: they run from left to right for whoever stands behind it too', async () => {
  const { THREE, m } = await make(true);
  assert.equal(m.material.side, THREE.FrontSide);
  // in front, x -1 is on the reader's left; behind, x +1 is
  assert.ok(hit(THREE, m, -1, 5).uv.x < 0.3 && hit(THREE, m, 1, 5).uv.x > 0.7);
  assert.ok(hit(THREE, m, 1, -5).uv.x < 0.3 && hit(THREE, m, -1, -5).uv.x > 0.7);
});
test('a plain back shows one corner of the sign all over, and faces away', async () => {
  const { THREE, m } = await make(false);
  for (const x of [-1.5, 0, 1.5]) { const h = hit(THREE, m, x, -5); assert.ok(h.uv.x < 0.01 && h.uv.y < 0.05); assert.ok(h.face.normal.z < -0.9); }
});
test('no sign of LA made from laSignTexture is drawn on both sides of one sheet', () => {
  for (const f of fs.readdirSync(path.join(__dirname, '../js')).filter(f => /^la.*\.js$/.test(f))) read(f).split('\n').forEach((l, i) => assert.ok(!(/laSignTexture\(/.test(l) && /DoubleSide/.test(l)), `${f}:${i + 1}`));
});
