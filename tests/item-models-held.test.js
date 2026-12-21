'use strict';
// A heaped fruit basket (js/items3d.js fruitBasket) is a few draw calls, with every fruit still there at its size.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

it('a basket of fruit: at most 6 meshes, every fruit in it, 0.3 m across', () => {
  const { run } = loadReal();
  for (const [name, count] of [['Blueberries', 60], ['Okanagan Peaches', 9], ['Cherries', 30], ['Heritage Tomatoes', 5]]) {
    const r = run(`(() => { const m = buildItemModel3D(${JSON.stringify(name)}, { label: false }); let n = 0, most = 0;
      m.traverse(o => { if (!o.isMesh) return; n++; most = Math.max(most, o.geometry.attributes.position.count / (o.geometry.index ? 1e9 : 1)); });
      const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); return [n, most, s.x]; })()`);
    assert.ok(r[0] <= 6, `${name}: ${r[0]} meshes`);
    assert.ok(r[1] >= count * 100, `${name}: ${r[1]} vertices in its biggest part`);
    assert.ok(Math.abs(r[2] - 0.31) < 0.02, `${name}: ${r[2]} m`);
  }
});

it('a shape that only stands for "some thing" is hidden while the real model loads', () => {
  const { ctx, run } = loadReal();
  ctx.THREE = Object.create(ctx.THREE); ctx.THREE.GLTFLoader = class { load(url, ok, _, fail) {} };
  run(`document.dispatchEvent = () => {}; __m = buildItemModel3D('A tote of workshop supplies', { label: false }); __s = buildItemModel3D('A pair of cross-country skis', { label: false });`);
  assert.equal(run(`__m.userData.drawnModel.visible`), false);
  assert.equal(run(`__s.userData.drawnModel.visible`), true);   // (drawn as skis: fine to show)
});
