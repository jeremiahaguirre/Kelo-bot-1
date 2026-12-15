'use strict';

// Off the planner's grid (x 88 / z -172), a land machine follows the LA-only roads' centre lines (js/driving.js
// drvChainRoute) instead of a straight line: Bridge Lane, the rail bridge and the Helipad link
// (fix/std-blender-buildings). Here: three made-up LA-only roads in the same shape.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const setup = (la, extra = '') => `
  globalThis.laExpansionOn = () => ${la};
  KELO_ROADS.push(
    { id: 't_lane', laOnly: true, w: 10.4, pts: [[100, -100], [140, -100]] },
    { id: 't_bridge', laOnly: true, elevated: true, w: 10.4, pts: [[140, -100], [200, -100], [240, -160]] },
    { id: 't_link', laOnly: true, w: 10.4, pts: [[240, -160], [250, -180], [210, -185]] },
    { id: 't_under', laOnly: true, w: 10.4, pts: [[170, -60], [170, -140]] });
  ${extra}`;

describe('road chain off the grid', () => {
  it('drives along the roads from one end to the goal by the last one, not straight across', () => {
    const { run } = loadBundle();
    const r = run(`(() => { ${setup(true)} return drvChainRoute({ x: 102, z: -101 }, { x: 214, z: -186 }, { half: 1.4 }); })()`);
    assert.ok(r, 'a route');
    const has = (x, z) => r.some(p => Math.hypot(p.x - x, p.z - z) < 0.01);
    assert.ok(has(140, -100) && has(200, -100) && has(240, -160) && has(250, -180), JSON.stringify(r));
    assert.deepEqual([r[r.length - 1].x, r[r.length - 1].z], [214, -186]);
    // every step on a road's line (or the last short step off it)
    for (let i = 1; i < r.length - 1; i++) assert.ok(Math.abs(r[i].z + 100) < 0.01 || r[i].x >= 200, JSON.stringify(r[i]));
  });
  it('under an open span it keeps to the road below, not the deck over it', () => {
    const { run } = loadBundle();
    const r = run(`(() => { ${setup(true, 'globalThis.railBridgeInOpening = (x, z) => Math.abs(x - 170) < 6 && Math.abs(z + 100) < 6; globalThis.railBridgeOnTop = () => false;')}
      return drvChainRoute({ x: 170, z: -99 }, { x: 170, z: -138 }, { half: 1.4 }); })()`);
    assert.ok(r);
    assert.ok(r.every(p => Math.abs(p.x - 170) < 0.01), JSON.stringify(r));
  });
  it('on the deck over the span it stays on the bridge', () => {
    const { run } = loadBundle();
    const r = run(`(() => { ${setup(true, 'globalThis.railBridgeInOpening = (x, z) => Math.abs(x - 170) < 6 && Math.abs(z + 100) < 6; globalThis.railBridgeOnTop = () => true;')}
      return drvChainRoute({ x: 170, z: -101 }, { x: 214, z: -186 }, { half: 1.4 }); })()`);
    assert.ok(r);
    assert.ok(Math.abs(r[0].z + 100) < 0.01 && r.some(p => p.x === 200 && p.z === -100), JSON.stringify(r));
  });
  it('with LA off (the roads are not there) and for a goal far from every road: none', () => {
    const { run } = loadBundle();
    assert.equal(run(`(() => { ${setup(false)} return drvChainRoute({ x: 102, z: -101 }, { x: 214, z: -186 }, { half: 1.4 }); })()`), null);
    assert.equal(run(`(() => { ${setup(true)} return drvChainRoute({ x: 102, z: -101 }, { x: 300, z: -300 }, { half: 1.4 }); })()`), null);
  });
});
