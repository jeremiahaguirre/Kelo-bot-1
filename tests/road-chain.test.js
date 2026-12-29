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
    // (the corners; the straight join of the lane and the bridge at (140, -100) is no corner and is left out)
    assert.ok(has(200, -100) && has(240, -160) && has(250, -180), JSON.stringify(r));
    assert.ok(!has(140, -100), 'a join in a straight line is not a waypoint: ' + JSON.stringify(r));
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
    const r = run(`(() => { ${setup(true, 'globalThis.railBridgeInOpening = (x, z) => Math.abs(x - 170) < 6 && Math.abs(z + 100) < 6; globalThis.railBridgeOnTop = () => true; globalThis.railBridgeRawSurfaceAt = (x, z) => (Math.abs(x - 170) < 6 && Math.abs(z + 100) < 6 ? 6.8 : null);')}
      return drvChainRoute({ x: 170, z: -101 }, { x: 214, z: -186 }, { half: 1.4 }); })()`);
    assert.ok(r);
    assert.ok(Math.abs(r[0].z + 100) < 0.01 && r.some(p => p.x === 200 && p.z === -100), JSON.stringify(r));
  });
  it('the real rail bridge: a goal in the yard beside it gets no way over the deck, one on the deck does, and from the deck to the yard none straight off it (BUG-307)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { globalThis.laExpansionOn = () => true; railBridgeBot = null; const g = drvChainGraph(), up = (x, z) => { const q = drvChainNearest({ x, z }, g, DRV_CHAIN_OFF); return q && !!q.sg.r.elevated; };
      const out = {}; for (const [n, x, z] of [['yard', 90, -106], ['yard north', 100, -104], ['valley side', 96, -84], ['deck', 90, -94], ['deck edge', 90, -98], ['over the rail', 116, -94], ['under the span', 62, -94], ['ramp', 200, -96], ['lane', -76, -96], ['link', 283, -168]]) out[n] = up(x, z);
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, { yard: null, 'yard north': null, 'valley side': null, deck: true, 'deck edge': true, 'over the rail': true, 'under the span': null, ramp: true, lane: false, link: false });
  });
  it('from the bridge to a place on the grid: along the roads to the grid first, not straight off the bridge (BUG-307)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { globalThis.laExpansionOn = () => true; railBridgeBot = null; const asked = []; drvEdgeRoute = (a, b) => { asked.push([a.x, a.z, pathOffGrid(a)]); return [{ x: b.x, z: b.z }]; }; drvFindPath = (a, b) => { asked.push([a.x, a.z, pathOffGrid(a)]); currentPathPartial = false; return [{ x: b.x, z: b.z }]; };
      const go = (x, z, tx = 62, tz = -120) => { const way = drvChainRoute({ x, z }, { x: tx, z: tz }, { half: 1.4 }); return way && way.map(p => [Math.round(p.x), Math.round(p.z)]); };
      return JSON.stringify({ deck: go(150, -94), pad: go(255, -196), yard: go(96, -106), deckToYard: go(150, -94, 90, -106), deckOnGrid: go(79, -95, 90, -106), asked }); })()`));
    for (const w of [r.deck, r.pad]) { assert.ok(w.some(p => p[0] === -73 && p[1] === -94) || w.some(p => p[0] < -70), JSON.stringify(w)); assert.deepEqual(w[w.length - 1], [62, -120]); }
    assert.ok(r.deckToYard.some(p => p[0] < -70), JSON.stringify(r.deckToYard)); assert.deepEqual(r.deckToYard[r.deckToYard.length - 1], [90, -106]);
    assert.ok(r.deckOnGrid[0][1] === -94 && r.deckOnGrid[1][1] === -94 && r.deckOnGrid[1][0] < -70, 'down the whole ramp first: ' + JSON.stringify(r.deckOnGrid));
    assert.ok(r.asked.length === 4 && r.asked.every(a => a[2] === false), JSON.stringify(r.asked));
    assert.equal(r.yard, null);
  });
  it('with LA off (the roads are not there) and for a goal far from every road: none', () => {
    const { run } = loadBundle();
    assert.equal(run(`(() => { ${setup(false)} return drvChainRoute({ x: 102, z: -101 }, { x: 214, z: -186 }, { half: 1.4 }); })()`), null);
    assert.equal(run(`(() => { ${setup(true)} return drvChainRoute({ x: 102, z: -101 }, { x: 300, z: -300 }, { half: 1.4 }); })()`), null);
  });
  it('a straight join listed twice is no waypoint (the pickup passed (-73,-94) 0.6 u aside and turned back for it)', () => {
    const { run } = loadBundle();
    const r = run(`drvChainSimplify([{ x: -95, z: -108 }, { x: -90, z: -98 }, { x: -80, z: -94 }, { x: -73, z: -94 }, { x: -73, z: -94 }, { x: 95.2, z: -94 }, { x: 137.2, z: -94 }, { x: 200, z: -94 }, { x: 202.94, z: -94.14 }, { x: 240, z: -130 }])`);
    const pts = r.map(p => [p.x, p.z]);
    assert.ok(!pts.some(([x, z]) => x === -73 && z === -94), JSON.stringify(pts));
    assert.ok(!pts.some(([x]) => x === 95.2 || x === 137.2), JSON.stringify(pts));
    // the corners and both ends stay
    assert.deepEqual(pts[0], [-95, -108]); assert.deepEqual(pts[pts.length - 1], [240, -130]);
    assert.ok(pts.some(([x, z]) => x === -90 && z === -98) && pts.some(([x, z]) => x === -80 && z === -94), JSON.stringify(pts));
  });
});

describe('a machine rounding a corner of its route', () => {
  const corner = (p, clearUpTo) => `(() => {
    globalThis.segmentClear = (x0, z0, x1, z1) => Math.hypot(x1 - x0, z1 - z0) < ${clearUpTo};
    currentPath = [{ x: -80, z: -94 }, { x: 203, z: -94 }];
    const passed = drvPassCorner({ x: ${p[0]}, z: ${p[1]} }, { half: 1.0 });
    return { passed, next: [currentPath[0].x, currentPath[0].z] };
  })()`;
  it('ticks off a corner passed 0.9 u inside when the next 8 u are clear, though the whole next leg (283 u) is not', () => {
    const { run } = loadBundle();
    const r = run(corner([-80.4, -93.1], 20));
    assert.equal(r.passed, true);
    assert.deepEqual([...r.next], [203, -94]);
  });
  it('keeps a corner still ahead with the way past it blocked', () => {
    const { run } = loadBundle();
    const r = run(corner([-81.5, -95], 0));
    assert.equal(r.passed, false);
    assert.deepEqual([...r.next], [-80, -94]);
  });
});

// BUG-657: what stands on such a road is known from afar, as on the pass
describe('a road off the grid with something on it', () => {
  const RING = [[184, -186, 1, 30], [244, -186, 1, 30], [214, -216, 30, 1], [214, -156, 30, 1]].map(q => `obstacleBox(${q}, { building: 't' })`).join();   // (round the place it goes to)
  const ask = (boxes, me = '') => { const { run } = loadBundle(); return JSON.parse(run(`(() => { ${setup(true)} drvOtherVehicles = () => []; drvBadGround = () => false; drvChainOnBridge = () => false;
    const me = { half: 1.4, len: 10, kind: 'car' ${me} }, a = { x: 102, z: -101 }, b = { x: 214, z: -186 }, chain = drvChainRoute(a, b, me); drvEdgeRoute = () => null; currentPathPartial = false; worldObstacles = [${boxes}]; obstacleVersion++;
    const r = drvChainOpen(chain, a, b, me); return JSON.stringify({ same: r === chain, shut: Boolean(r.shut), partial: currentPathPartial, near: r.shut ? null : Math.min(...r.slice(1).map((q, i) => Math.abs((r[i].z + q.z) / 2 + 100) < 1 && Math.min(r[i].x, q.x) < 120 && Math.max(r[i].x, q.x) > 120 ? 0 : 9)) }); })()`)); };
  it('nothing there: the road as it is', () => assert.deepEqual(ask(''), { same: true, shut: false, partial: false, near: 0 }));
  it('a block on it: laid round it', () => { const r = ask('obstacleBox(120, -100, 2, 2, { building: "t" })'); assert.equal(r.shut, false); assert.equal(r.same, false); assert.equal(r.near, 9); });
  it('walled off: shut, and no way is said to be one', () => { const r = ask(RING); assert.equal(r.shut, true); assert.equal(r.partial, true); });
  it('a rig under way keeps its line; asked for the whole way it is told', () => {
    const wall = RING, on = ", artic: { turnR: 12 }";
    assert.equal(ask(wall, on).same, true);
    const { run } = loadBundle(); assert.equal(run(`(() => { drvState.wholeWay = true; drvRoadClear = () => null; const r = drvChainOpen([{ x: 0, z: 0 }], { x: 0, z: 0 }, { x: 9, z: 9 }, { half: 1.4, len: 24, artic: {} }); return r.shut; })()`), true);
  });
});
