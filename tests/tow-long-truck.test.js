'use strict';
// BUG-522: no long truck was ever towed in: its box, as wide as its body all along, kept him 0.6 u from the front tyre he has to kneel at
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const vm = require('node:vm'), THREE = require('three');
const s = fs.readFileSync(path.join(__dirname, '..', 'js', 'maintenance.js'), 'utf8'), i = s.indexOf('const MAINT_LIFT_TRUCK'), j = s.indexOf('let maintLiftHold', i);
const boxes = rear => {
  assert.ok(i > 0 && j > i);
  // (the dump truck as measured: 11.66 long, 2.00 half its width, he kneels 2.46 from its middle)
  const m = new THREE.Group(), v = { id: 't', kind: 'truck', x: 40, z: -20, rotY: 0.7 }; m.position.set(v.x, 0, v.z); m.rotation.y = v.rotY; m.updateMatrixWorld(true);
  const ctx = vm.createContext({ THREE, Math, KELO_RADIUS: 0.55, vehicleMeshes: { t: m }, parkBody: () => ({ cx: 0, len: 11.66, half: 2 }), drvSize: () => ({ foot: 2 }),
    maintLiftPlace: (t, q, r, what, k) => { const p = m.localToWorld(new THREE.Vector3(r ? -3.6 : 3.9, 0, k ? 2.46 : -2.46)); return { x: p.x, z: p.z }; },
    obstacleBox: (x, z, hw, hd, o) => ({ x, z, hw, hd, ...o }) });
  const L = vm.runInContext(s.slice(i, j) + `maintLiftTruckBoxes(v9, {}, ${rear})`, Object.assign(ctx, { v9: v }));
  return L.map(b => { const p = m.worldToLocal(new THREE.Vector3(b.x, 0, b.z)); assert.ok(Math.abs(p.z) < 1e-9); return { x0: p.x - b.hw, x1: p.x + b.hw, half: b.hd }; }).sort((p, q) => p.x0 - q.x0);
};
describe('a long truck being hooked up to the tow truck', () => {
  it('lets him kneel at the tyres of the lifted axle and is as wide as it is behind them', () => {
    for (const rear of [false, true]) {
      const L = boxes(rear), near = rear ? L[0] : L[1], far = rear ? L[1] : L[0], x = rear ? -3.6 : 3.9;
      assert.ok(Math.abs(L[0].x0 + 5.83) < 1e-6 && Math.abs(L[1].x1 - 5.83) < 1e-6 && Math.abs(L[0].x1 - L[1].x0) < 1e-6, 'end to end');
      assert.ok(near.x0 < x - 0.5 && near.x1 > x + 0.5, 'the axle is in the narrow part'); assert.ok(2.46 - near.half > 0.55, 'room for him: ' + near.half); assert.equal(far.half, 2);
    }
  });
});
