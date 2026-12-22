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

it('BUG-172: long and big things at their real size, each with a model of its own; what only sounds like one has none of them', () => {
  const { run } = loadReal(), file = n => run(`(e => e && e.file)(realModelEntry(${JSON.stringify(n.toLowerCase())}))`);
  for (const [n, f, m] of [['A camera tripod', 'camera-tripod', 0.61], ['A canoe paddle', 'canoe-paddle', 1.449], ['A bamboo pole', 'bamboo-pole', 2.44], ['A flag pole', 'flag-pole', 1.83],
    ['A cello', 'cello', 1.241], ['A crowbar', 'crowbar', 0.761], ['A rolled rug', 'rolled-rug', 1.6], ['A rolled-up wool rug', 'rolled-rug', 1.6], ['A surfboard', 'surfboard', 2.74]]) {
    assert.equal(file(n), `items/${f}.glb`, n);
    assert.equal(run(`realModelEntry(${JSON.stringify(n.toLowerCase())}).metres`), m, n);
  }
  assert.deepEqual(JSON.parse(run(`JSON.stringify(['A canoe paddle', 'A canoe', 'A paddle board', 'A canoe with a paddle', 'A kayak and paddle'].map(n => Boolean(vehicleTypeFor(n))))`)), [false, true, true, true, true], 'a paddle is no canoe');
  for (const [n, f] of [['A ping pong paddle', 'canoe-paddle'], ['A paddle board', 'canoe-paddle'], ['A flag pole bracket', 'flag-pole'], ['A cello bow', 'cello'], ['A tripod bag', 'camera-tripod'], ['A wool rug', 'rolled-rug'], ['A door mat', 'rolled-rug']]) assert.notEqual(file(n), `items/${f}.glb`, n);
});

it('BUG-172: a backpack hangs by its loop, a burlap sack is limp cloth; both at their real size', () => {
  const { run } = loadReal();
  const look = n => JSON.parse(run(`(() => { const m = lifeSize(buildItemModel3D(${JSON.stringify(n)}, { label: false })), b = new THREE.Box3().setFromObject(m, true), s = b.getSize(new THREE.Vector3()).divideScalar(1.6), c = new Set();
    m.traverse(o => { if (o.isMesh) c.add(o.material.userData.surfaceKey); }); return JSON.stringify({ s: s.toArray(), y0: b.min.y, soft: Boolean(m.userData.soft), hang: m.userData.hangAt || null, c: [...c], bends: Boolean(softPrepare(m)) }); })()`));
  for (const [n, h, w, d] of [['A backpack', 0.475, 0.3, 0.27], ['A hiking backpack', 0.68, 0.42, 0.36]]) {
    const r = look(n), at = `${n}: ${JSON.stringify(r)}`;
    assert.ok(Math.abs(r.s[1] - h) < 0.03 && Math.abs(r.s[0] - w) < 0.04 && Math.abs(r.s[2] - d) < 0.06, at);
    assert.ok(Math.abs(r.y0) < 0.005 && r.c.includes('canvas'), at);
    assert.ok(Math.abs(r.hang[1] - r.s[1]) < 0.02, `its loop is its top: ${at}`);
    assert.equal(r.bends, false, `packed, it is not draped over his hands: ${at}`);
  }
  const s = look('A burlap sack'), at = JSON.stringify(s);
  assert.ok(Math.abs(s.s[0] - 0.58) < 0.02 && Math.abs(s.s[2] - 0.51) < 0.02 && s.s[1] < 0.04, at);
  assert.ok(s.soft && s.bends && s.c.includes('burlap'), at);
});
