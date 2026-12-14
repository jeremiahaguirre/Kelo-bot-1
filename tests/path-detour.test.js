'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/scene.js pathDetourNote: a walk whose path is much longer than the straight line is written down
// (window.keloPathDetours) with its nodes and what stands on the straight line; ordinary walks are not
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
const start = src.indexOf('const KELO_DETOUR_RATIO');
const end = src.indexOf('// Reused between searches');
const make = (obstacles) => {
  const window = {};
  const ctx = vm.createContext({ window, worldObstacles: obstacles, KELO_RADIUS: 0.55, currentPathPartial: false,
    obstacleHoldsTarget: () => false, obstacleProbe: (o, x, z) => ({ d: Math.hypot(o.x - x, o.z - z) - o.r }) });
  vm.runInContext(src.slice(start, end) + '\nthis.note = pathDetourNote;', ctx);
  return { note: ctx.note, window };
};
describe('walk paths: detours are recorded', () => {
  it('a path over twice the straight line and over 80 u is recorded with its nodes and the blocker on the line', () => {
    const { note, window } = make([{ x: 20, z: 0, r: 2 }]);
    const n = note({ x: 0, z: 0 }, { x: 40, z: 0 }, [{ x: 20, z: 60 }, { x: 40, z: 0 }]);
    assert.ok(n);
    assert.equal(n.straight, 40);
    assert.ok(n.length > 120);
    assert.equal(JSON.stringify(n.nodes), '[[20,60],[40,0]]');
    assert.equal(n.blockers.length, 1);
    assert.equal(n.blockers[0].x, 20);
    assert.equal(window.keloPathDetours.length, 1);
  });
  it('an ordinary walk, a short detour and a long straight walk are not recorded', () => {
    const { note, window } = make([]);
    assert.equal(note({ x: 0, z: 0 }, { x: 28, z: 0 }, [{ x: 14, z: 3 }, { x: 28, z: 0 }]), null);
    assert.equal(note({ x: 0, z: 0 }, { x: 10, z: 0 }, [{ x: 20, z: 20 }, { x: 10, z: 0 }]), null);     // under 80 u
    assert.equal(note({ x: 0, z: 0 }, { x: 150, z: 0 }, [{ x: 150, z: 0 }]), null);                         // long, not a detour
    assert.equal(window.keloPathDetours, undefined);
  });
  it('only the last 12 are kept', () => {
    const { note, window } = make([]);
    for (let i = 0; i < 15; i++) note({ x: 0, z: 0 }, { x: 10, z: 0 }, [{ x: 0, z: 100 + i }, { x: 10, z: 0 }]);
    assert.equal(window.keloPathDetours.length, 12);
    assert.equal(JSON.stringify(window.keloPathDetours[0].nodes[0]), '[0,103]');
  });
});
