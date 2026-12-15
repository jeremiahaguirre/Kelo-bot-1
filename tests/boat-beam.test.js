'use strict';

// drvSize (js/driving.js) keeps its first measure per vehicle; a rowboat measured with its oars turned out was
// 4.89 u across (fix/std-blender-vehicles). Its width is the real beam: Lowe V1260, 1.52 m (2.432 u).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('boat beam', () => {
  it('a boat measured with its oars out is planned at the V1260 beam, 1.52 m', () => {
    const { run } = loadBundle();
    const wid = run(`(() => {
      const v = { id: 'rb', name: 'A rowboat', kind: 'boat' };
      const m = { rotation: { y: 0.7 }, position: { x: 0, y: 0, z: 0 }, updateMatrixWorld() {}, traverse() {} };
      const OrigBox = THREE.Box3;
      THREE.Box3 = function () { return { expandByObject() {}, getSize: () => ({ x: 5.9, y: 1, z: 4.89 }), min: { x: -2.95 }, max: { x: 2.95 } }; };
      try { return drvSize(v, m).wid; } finally { THREE.Box3 = OrigBox; }
    })()`);
    assert.ok(Math.abs(wid - 1.52 * 1.6) < 1e-9, String(wid));
  });
});
