'use strict';
// Where his hands go on a thing he picks up or sets down (js/kelo-handoff.js), BUG-173: to the thing itself, not to its model's origin, at
// its real height whatever scale it is drawn at; a cello lies on its back, never on its strings.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { ctx, run } = loadBundle();
ctx.THREE = require('three');
const json = s => JSON.parse(run(`JSON.stringify(${s})`));
run(`scene = new THREE.Scene(); keloGroup = new THREE.Group(); scene.add(keloGroup); state.botAltitudeY = 0;
  function thing(name, k) { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.2)); m.position.set(0.15, 0.35, 0.02); o.add(m); o.scale.setScalar(k); o.userData.itemName = name; scene.add(o); return o; }`);

test('his palms go to both sides of its middle, level with its real height, at any scale', () => {
  for (const k of [1, 1.6]) {
    const r = json(`(() => { const o = thing('A watering can', ${k}); o.position.set(0, 0, 0.6); o.updateMatrixWorld(true); keloHandoffSides(o, 0.1, 1); return { l: _hoL.toArray(), r: _hoR.toArray() }; })()`);
    assert.ok(Math.abs((r.l[0] + r.r[0]) / 2 - 0.15 * k) < 1e-6, `middle ${(r.l[0] + r.r[0]) / 2} at scale ${k}`);
    assert.ok(Math.abs(r.l[1] - (0.1 + 0.5 * 0.45) * k) < 1e-6, `height ${r.l[1]} at scale ${k}`);
  }
});

test('a thing whose origin is not at its bottom is set down on the ground at any scale', () => {
  for (const k of [1, 1.6]) {
    assert.ok(Math.abs(run(`(() => { const o = thing('A box', ${k}), u = keloHandoffMeasure(o); return u.hoBottom * o.scale.y; })()`) - 0.1 * k) < 1e-6);
    assert.ok(Math.abs(run(`(() => { const o = thing('A box', ${k}), u = keloHandoffMeasure(o); return u.hoH * o.scale.y; })()`) - 0.5 * k) < 1e-6);
  }
});

test('a cello and a guitar lie on their back; a shovel as before', () => {
  const up = n => run(`(() => { const o = thing('${n}', 1), u = keloHandoffMeasure(o); u.hoH = 2; u.hoW = 0.4; keloGroup.attach(o); keloHand.down = null; keloHandoffDown(o, {}); const q = keloHand.down.qEnd; keloHand.down = null; return new THREE.Vector3(0, 0, 1).applyQuaternion(q).y; })()`);
  run('keloHandoffHandsLocal = v => v.set(0, 1, 0.5)');
  assert.ok(up('A cello') > 0.99 && up('An acoustic guitar') > 0.99);
  assert.ok(up('A flag pole') < -0.99);
});
