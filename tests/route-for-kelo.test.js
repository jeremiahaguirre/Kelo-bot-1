'use strict';

// While he rides, findPath is also asked for others (a companion following him, js/companions.js). Only a route
// that starts where he is is planned as his machine (js/driving.js drvForKelo) and may start a manoeuvre
// (js/manoeuvre.js manConsider).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('routes asked for others while he rides', () => {
  const ask = from => `(() => {
    state.botPos = { x: 20, z: -106 }; state.riding = 'pk';
    const calls = { drv: 0, man: 0 };
    drvRiding = () => ({ v: { id: 'pk' }, kind: 'pickup', half: 1.4, len: 7.5 });
    drvFindPath = () => { calls.drv++; return [{ x: 1, z: 1 }]; };
    manConsider = () => { calls.man++; return false; };
    findPath(${JSON.stringify(from)}, { x: 30, z: -100 });
    return calls;
  })()`;
  it('his own route is planned as his machine and may manoeuvre', () => {
    const { run } = loadBundle();
    const c = run(ask({ x: 20.5, z: -106 }));
    assert.equal(c.drv, 1); assert.equal(c.man, 1);
  });
  it("a companion's route is not, and starts no manoeuvre", () => {
    const { run } = loadBundle();
    const c = run(ask({ x: 50, z: 2 }));
    assert.equal(c.drv, 0); assert.equal(c.man, 0);
  });
});
