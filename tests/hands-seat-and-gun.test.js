// He sits on the seat of what he made, not on the top of its back; the gun is a part of its own on the garage's welder; the hall has welding gloves (Hands #9)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
test('seat height: a bench with a back is sat on at its seat, a stool at its top', () => {
  const src = read('js/shopmaker.js'), i = src.indexOf('function makerSeatTop('), body = src.slice(i, src.indexOf('\n    }\n', i) + 6);
  const top = new Function('THREE', body + '; return makerSeatTop;')(THREE), at = (g, w, h, d, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(0, y, z); g.add(m); };
  for (const face of [0, 1.1, -2.4]) {
    const bench = new THREE.Group(); at(bench, 2, 0.06, 0.6, 0.72, 0); at(bench, 2, 0.3, 0.05, 1.25, -0.28); at(bench, 1.9, 0.7, 0.05, 0.35, 0.2); bench.rotation.y = face; bench.visible = false; bench.updateMatrixWorld(true);
    assert.ok(Math.abs(top(bench, new THREE.Box3().setFromObject(bench), face) - 0.75) < 0.01); assert.equal(bench.visible, false);
  }
  const stool = new THREE.Group(); at(stool, 0.5, 0.06, 0.5, 0.7, 0); at(stool, 0.1, 0.7, 0.1, 0.35, 0); stool.updateMatrixWorld(true); assert.ok(Math.abs(top(stool, new THREE.Box3().setFromObject(stool), 0) - 0.73) < 0.01);
});
test('the welder on its cart has its gun as a part of its own', () => {
  const b = fs.readFileSync(path.join(root, 'assets/models/workshop/machines/hallmig.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  assert.ok(j.nodes.some(n => /^gun__/.test(n.name || ''))); assert.match(read('js/garage.js'), /GARAGE_MODEL_PARTS = \[[^\]]*'gun'/);
});
test('welding gloves lie in the garage hall and are put on for the frame weld', () => {
  assert.match(read('js/workgloves.js'), /key: 'glovesWeldG'[^}]*building: 'hall'/);
  for (const f of ['js/garage.js', 'js/bikestand.js']) assert.match(read(f), /gloveFor\(ctx, 'weld'\)[\s\S]{0,2500}gloveDone\(ctx\)/);
});
