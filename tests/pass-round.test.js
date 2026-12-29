'use strict';
// js/driving.js drvPassRound (BUG-287): the way over the pass is a fixed line down its road. A vehicle parked on that line is planned
// round from the start; with nothing there the line stays as it is. With no way round it is shut (BUG-657).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const ask = (box, found = true) => {
  const { run } = loadBundle();
  return JSON.parse(run(`(() => { let asked = 0;
    drvRiding = () => ({ kind: 'pickup', len: 7.5, half: 1.6, cx: 0, turnR: 7, v: { id: 'p' } }); drvOtherVehicles = () => ${JSON.stringify(box)};
    pathPassRoute = () => [{ x: 65, z: -7 }, { x: 62, z: -62 }, { x: 62, z: -102 }];
    drvFindPath = (a, b) => { const mid = a.z === -7 && b.z === -102; if (mid) asked++; currentPathPartial = mid && !${found}; return mid ? [{ x: 57, z: -60 }, { x: b.x, z: b.z }] : [{ x: b.x, z: b.z }]; };
    drvState.blockedFor = 'before'; const way = drvGridRoute({ x: 30, z: 0 }, { x: 72, z: -100 });
    return JSON.stringify({ asked, way: way.map(p => [p.x, p.z]), partial: currentPathPartial, blockedFor: drvState.blockedFor }); })()`));
};
const LINE = [[65, -7], [62, -62], [62, -102], [72, -100]];

describe('a vehicle parked on Pass Road', () => {
  it('on the line: the way goes round it from the start', () => {
    const r = ask([{ x: 64, z: -60, a: Math.PI / 2, hl: 7, hw: 2 }]);
    assert.deepEqual(r.way, [[65, -7], [57, -60], [62, -102], [72, -100]]);
    assert.equal(r.partial, false);
  });
  it('beside the road, or none: the line, and no search is spent on it', () => {
    for (const b of [[], [{ x: 74, z: -60, a: Math.PI / 2, hl: 7, hw: 2 }]]) { const r = ask(b); assert.deepEqual(r.way, LINE); assert.equal(r.asked, 0); }
  });
  it('right across it and no way round: shut, he does not drive up to it to be held there (BUG-657)', () => {
    const r = ask([{ x: 64, z: -60, a: 0, hl: 9, hw: 9 }], false);
    assert.equal(r.partial, true); assert.deepEqual(r.way, [[30, 0]]); assert.deepEqual([r.blockedFor.x, r.blockedFor.z], [72, -100]);
  });
  it('a little into the way and no way round by the grid: the line as before, the goal not marked as shut', () => {
    const r = ask([{ x: 65.7, z: -75, a: Math.PI / 2, hl: 7, hw: 2 }], false);
    assert.equal(r.asked, 1); assert.deepEqual(r.way, LINE); assert.equal(r.partial, false); assert.equal(r.blockedFor, 'before');
  });
});
