'use strict';
// The way over the range (js/scene.js pathPassRoute): planned again from inside the cut it goes on, never back to the
// mouth it came in by. Before, the pickup from the quarry road circled at (62, -98) for good (BUG-94).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/scene.js'), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const ctx = vm.createContext({ Math, WORKSHOP_LAND: { eastRoad: { minX: 62.6, maxX: 68.4, minZ: -26, maxZ: -8 }, pass: { minX: 51, maxX: 73, minZ: -101, maxZ: -23.6 } } });
vm.runInContext(cut('function pathPassRoute(', '// A walk whose path is much longer'), ctx);
const route = (from, to) => JSON.parse(JSON.stringify(vm.runInContext(`pathPassRoute(${JSON.stringify(from)}, ${JSON.stringify(to)})`, ctx)));

describe('the way over the range', () => {
  it('from one side to the other: the whole way, either way round', () => {
    const up = route({ x: 40, z: 0 }, { x: 90, z: -120 });
    assert.equal(up.length, 5);
    assert.deepEqual(up[4], { x: 62, z: -102 });
    assert.deepEqual(route({ x: 90, z: -120 }, { x: 40, z: 0 }), up.slice().reverse());
  });
  it('from inside the cut he goes on ahead, not back to its mouth', () => {
    for (const z of [-100, -93, -80, -66]) for (const x of [58, 62, 66]) {
      const r = route({ x, z }, { x: 60, z: -5 });
      assert.ok(r[0].z > z, `from (${x}, ${z}) first to z ${r[0].z}`);
    }
    for (const z of [-12, -20, -28]) {
      const r = route({ x: 66, z }, { x: 72, z: -110 });
      assert.ok(r[0].z < z, `from (66, ${z}) first to z ${r[0].z}`);
    }
  });
  it('to a place on the way: not past it and back', () => {
    const r = route({ x: 71, z: -110 }, { x: 67, z: -20 });
    assert.ok(r.every(p => p.z < -20), JSON.stringify(r));
  });
});
