'use strict';
// A land machine going somewhere off the planner's grid (the quarry at (-226, -226): no road goes there) leaves the
// grid at an open edge point the grid's planner reaches (js/driving.js drvGridExitRoute). Live (haul run on
// fix/std-vehicles3): the loaded low-loader stood at (92.3, -100.1), past the grid's east edge (x 88); with both ends
// off the grid the plain planner gave a straight line to (-98.1, -124.4), across the workshop, and the haul stopped
// at once ('stuck', 'The low-loader stopped short').
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const STUB = (blockFirst = 0) => `
  let calls = 0; const asked = [];
  drvFindPath = (a, b) => { asked.push([a.x, a.z, b.x, b.z]); calls++; currentPathPartial = calls <= ${blockFirst}; return currentPathPartial ? [{ x: a.x, z: a.z }] : [{ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, { x: b.x, z: b.z }]; };
  pathOffGridLeg = (a, b) => [{ x: b.x, z: b.z }];
  worldObstacles.length = 0; drvBadGround = () => false;`;

describe('a drive to a goal off the grid', () => {
  it('exits on the edges facing the goal only, the least way round first', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${STUB()} return JSON.stringify(drvGridExits({ x: 80, z: -100 }, { x: -226, z: -226 })); })()`));
    assert.ok(r.length > 20, 'edge points: ' + r.length);
    // west edge (x -60.8) or north edge (z near -173), never east or south
    assert.ok(r.every(p => Math.abs(p.x + 60.8) < 0.01 || p.z < -172), JSON.stringify(r.slice(0, 5)));
    const k = p => Math.hypot(p.x - 80, p.z + 100) + Math.hypot(-226 - p.x, -226 - p.z);
    for (let i = 1; i < r.length; i++) assert.ok(k(r[i]) >= k(r[i - 1]) - 1e-9, 'sorted');
  });
  it('from just past the east edge (the loaded rig at (92.3, -100.1)): onto the grid, to an exit, then on, never straight across', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${STUB()} const p = drvGridExitRoute({ x: 92.3, z: -100.1 }, { x: -203.5, z: -226 }); return JSON.stringify({ p, asked, partial: currentPathPartial }); })()`));
    assert.ok(r.p, 'a route');
    assert.equal(r.partial, false);
    const [first] = r.p, last = r.p[r.p.length - 1];
    assert.ok(first.x <= 88 && first.x > 85 && Math.abs(first.z + 100.1) < 0.01, 'first onto the grid at its edge: ' + JSON.stringify(first));
    assert.deepEqual([last.x, last.z], [-203.5, -226]);
    // the grid's planner is asked from the edge point, not from off the grid
    assert.ok(r.asked[0][0] <= 88, JSON.stringify(r.asked[0]));
    // no leg jumps from east of the grid to west of it
    for (let i = 1; i < r.p.length; i++) assert.ok(!(r.p[i - 1].x > 0 && r.p[i].x < -62), 'a straight leg across: ' + JSON.stringify(r.p));
  });
  it('an exit the planner cannot reach is passed over for the next', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${STUB(2)} const p = drvGridExitRoute({ x: 40, z: -100 }, { x: -203.5, z: -226 }); return JSON.stringify({ p, n: asked.length, log: drvLog.slice(-1) }); })()`));
    assert.ok(r.p && r.n === 3, JSON.stringify(r));
    assert.equal(r.log[0].what, 'grid-exit');
    assert.equal(r.log[0].tried, 3);
  });
  it('a machine that must turn first gets only the way to its turn spot (planned again from there)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${STUB()} drvFindPath = (a, b) => { currentPathPartial = false; return [{ x: a.x - 9, z: a.z - 1 }]; };
      return JSON.stringify(drvGridExitRoute({ x: 40, z: -100 }, { x: -203.5, z: -226 })); })()`));
    assert.deepEqual(r, [{ x: 31, z: -101 }]);
  });
  it('too far off the grid, or nowhere open: none (the plain planner keeps it)', () => {
    const { run } = loadBundle();
    assert.equal(run(`(() => { ${STUB()} return drvGridExitRoute({ x: 160, z: -100 }, { x: -203.5, z: -226 }); })()`), null);
    assert.equal(run(`(() => { ${STUB(99)} return drvGridExitRoute({ x: 40, z: -100 }, { x: -203.5, z: -226 }); })()`), null);
  });
});
describe('a drive to a spot just past the grid edge', () => {
  it('keeps the plain planner (live: the empty rig run-out point (129.3, -97) went round an exit and back)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      let used = 0; const base = drvGridExitRoute; drvGridExitRoute = (a, b) => { used++; return base(a, b); };
      state.vehicles = [{ id: 'rig', name: LOWLOADER_ASK, kind: 'lowloader', x: 80, z: -100, rotY: 0 }];
      vehicleMeshes.rig = new THREE.Group(); state.riding = 'rig'; state.ridingMode = 'land'; state.botPos = { x: 80, z: -100 };
      const me = drvRiding(); if (me) me.v = state.vehicles[0];
      try { findPath({ x: 80, z: -100 }, { x: 93.3, z: -96 }); findPath({ x: 80, z: -100 }, { x: 129.3, z: -97 }); } catch (e) {}
      const near = used; try { findPath({ x: 80, z: -100 }, { x: -203.5, z: -226 }); } catch (e) {}
      return JSON.stringify({ near, far: used - near }); })()`));
    assert.equal(r.near, 0, JSON.stringify(r));
    assert.equal(r.far, 1, JSON.stringify(r));
  });
});
