'use strict';
// Past the grid's west edge, on the way to the quarry (no road by it), with LA there: inside the edge the way was planned out over it, outside
// it back in by a gate, and so on for good (BUG-546: the dump truck round and round by (-65, -130)). Sent back in a second time on one
// drive he keeps to the way out (js/driving.js drvRingIn). The planner here is the game's own; only the search on the grid is a stub.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// the places the truck planned from, live: outside, inside, outside, inside
const OUT = [-85, -147], IN = [-58, -145], OUT2 = [-73, -152], IN2 = [-58, -140], QUARRY = [-175, -178];
const ask = body => JSON.parse(loadBundle().run(`(() => {
  globalThis.laExpansionOn = () => true; railBridgeBot = null; worldObstacles.length = 0; drvBadGround = () => false;
  drvFindPath = (a, b) => { currentPathPartial = false; return [{ x: a.x, z: a.z }, { x: b.x, z: b.z }]; };
  let shut = false;
  pathOffGridLeg = (a, b) => { currentPathPartial = shut && a.x < -62; return [{ x: b.x, z: b.z }]; };
  drvOffGridPath = (base, a, b) => { currentPathPartial = shut && a.x < -62; return [{ x: b.x, z: b.z }]; };
  state.vehicles = [{ id: 'dump', name: 'Dump truck', kind: 'truck', x: 0, z: 0, rotY: 0 }, { id: 'two', name: 'Dump truck', kind: 'truck', x: 20, z: 0, rotY: 0 }];
  for (const v of state.vehicles) vehicleMeshes[v.id] = new THREE.Group();
  state.riding = 'dump'; state.ridingMode = 'land';
  // 'back': over the grid's edge again though he is outside it; 'out': to the goal without that
  const go = (p, g = ${JSON.stringify(QUARRY)}) => { state.botPos = { x: p[0], z: p[1] }; const way = findPath({ x: p[0], z: p[1] }, { x: g[0], z: g[1] });
    const e = way[way.length - 1]; return !pathOffGrid({ x: p[0], z: p[1] }) ? 'over' : way.some(q => !pathOffGrid(q)) ? 'back' : Math.hypot(e.x - g[0], e.z - g[1]) < 1 ? 'out' : 'elsewhere'; };
  const OUT = ${JSON.stringify(OUT)}, IN = ${JSON.stringify(IN)}, OUT2 = ${JSON.stringify(OUT2)}, IN2 = ${JSON.stringify(IN2)};
  return JSON.stringify((() => { ${body} })()); })()`));

describe('the ring at the grid\'s west edge (BUG-546)', () => {
  it('sent back in once as before, the second time he keeps to the way out, and stays with it', () => {
    assert.deepEqual(ask('return [go(OUT), go(IN), go(OUT2), go(IN2), go(OUT), go(OUT2)];'), ['back', 'over', 'out', 'over', 'out', 'out']);
  });
  it('planned again and again from outside, without having been in between, nothing changes', () => {
    assert.deepEqual(ask('return [go(OUT), go(OUT2), go(OUT), go(OUT2)];'), ['back', 'back', 'back', 'back']);
  });
  it('another goal or another vehicle begins anew', () => {
    assert.deepEqual(ask('go(OUT); go(IN); const a = go(OUT2); go(IN, [40, -120]); return [a, go(OUT2)];'), ['out', 'back']);
    assert.deepEqual(ask("go(OUT); go(IN); const a = go(OUT2); state.riding = 'two'; return [a, go(OUT2)];"), ['out', 'back']);
  });
  it('the open ground blocked: back in as before', () => {
    assert.deepEqual(ask('go(OUT); go(IN); const a = go(OUT2); shut = true; const b = go(OUT2); return [a, b];'), ['out', 'back']);
  });
});
