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
  const ctx = vm.createContext({ window, worldObstacles: obstacles, KELO_RADIUS: 0.55, currentPathPartial: false, state: { moodTitle: 'Carrying firewood', currentLocKey: 'custom', riding: null }, currentActivityKey: 'chop',
    obstacleHoldsTarget: () => false, obstacleProbe: (o, x, z) => ({ d: Math.hypot(o.x - x, o.z - z) - o.r }) });
  vm.runInContext(src.slice(start, end) + '\nthis.note = pathDetourNote; this.track = pathTripTrack; this.finish = pathTripFinish;', ctx);
  return { note: ctx.note, track: ctx.track, finish: ctx.finish, window };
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

  it('any router: a walk that travels over twice the straight line is recorded as a trip, with its trail and what he was doing', () => {
    const { track, finish, window } = make([]);
    // target (40,0) from (0,0): he goes out to z=60 and back, a step of 1 u at a time
    let x = 0, z = 0; track(x, z, { x: 40, z: 0 });
    for (let i = 0; i < 60; i++) { z += 1; track(x, z, { x: 40, z: 0 }); }
    for (let i = 0; i < 40; i++) { x += 1; track(x, z, { x: 40, z: 0 }); }
    for (let i = 0; i < 60; i++) { z -= 1; track(x, z, { x: 40, z: 0 }); }
    const n = finish({ x, z });
    assert.ok(n);
    assert.equal(n.kind, 'trip');
    assert.equal(n.straight, 40);
    assert.ok(n.travelled >= 159);
    assert.equal(n.doing.mood, 'Carrying firewood');
    assert.equal(n.doing.activity, 'chop');
    assert.ok(n.trail.length >= 6 && n.trail.length <= 40);
    assert.equal(window.keloPathDetours.length, 1);
  });
  it('a jump of more than 6 u in one frame is recorded even on a short walk; an ordinary walk is not', () => {
    const { track, finish, window } = make([]);
    track(0, 0, { x: 10, z: 0 }); track(5, 0, { x: 10, z: 0 }); track(10, 0, { x: 10, z: 0 });
    assert.equal(finish({ x: 10, z: 0 }), null);
    track(0, 0, { x: 30, z: 0 }); track(1, 0, { x: 30, z: 0 }); track(40, 0, { x: 30, z: 0 });   // (a 39 u jump)
    const n = finish({ x: 40, z: 0 });
    assert.ok(n);
    assert.equal(n.biggestJump, 39);
    assert.equal(window.keloPathDetours.length, 1);
  });
  it('a new target ends the walk before it and starts the next one', () => {
    const { track, window } = make([]);
    track(0, 0, { x: 10, z: 100 }); for (let i = 1; i <= 100; i++) track(0, i, { x: 10, z: 100 });
    track(0, 100, { x: 200, z: 100 });
    assert.equal(window.keloPathDetours, undefined);   // (100 u straight: not a detour)
  });
});
