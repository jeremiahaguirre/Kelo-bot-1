'use strict';
// BUG-572: a road he laid out himself was staked and never built. What stopped it, each by itself; the whole road is played in the browser
// (.claude/handoffs/fix-driving-end/)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js', 'js/blasting.js'], { setInterval: () => 0, clearInterval: () => {} });
  runInCtx(ctx, `
    state.vehicles = []; state.worldEdits = []; state.botPos = { x: 0, z: 0 };
    var KELO_RADIUS = 0.35, vehicleMeshes = {}, moved = [], worldObstacles = [], valleyTrees = [];
    vehicleTypeFor = () => ({ mode: 'land' });
    drvSize = () => ({ half: 1.5, len: 8, cx: 0 });
    segDist = (px, pz, s) => { const dx = s.toX - s.x, dz = s.toZ - s.z, t = Math.max(0, Math.min(1, ((px - s.x) * dx + (pz - s.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - s.x - dx * t, pz - s.z - dz * t); };
    offLimits = () => false; obstacleClearAt = () => true;
    getAnalyticalGroundHeight = () => 0; obstacleProbe = (o, x, z) => ({ d: Math.hypot(x - o.x, z - o.z) - o.r });
    driveVehicle = async (v, to, label, opts) => { moved.push([v.id, opts && opts.ownPower]); v.x = to.x; v.z = to.z; return true; };
    function park(id, x, z) { const v = { id, name: 'A ' + id, kind: id, x, z }; state.vehicles.push(v); vehicleMeshes[id] = {}; return v; }
  `);
  return ctx;
}
const ROAD = '{ id: 1, x: 0, z: -40, toX: 30, toZ: -40, width: 5.6 }';

describe('a road of his own gets built', () => {
  it('the rock check sees what stands there for good, not his own stakes or a parked machine', () => {
    const ctx = setup(), check = o => runInCtx(ctx, `worldObstacles = [${o}]; blastRouteCheck(0, -40, 30, -40, 5.6)`);
    assert.ok(check('{ x: 10, z: -37, r: 0.1, drawn: true }'), 'a stake');
    assert.ok(check("{ x: 10, z: -40, r: 2, parkedMachine: 'dozer' }"), 'the dozer');
    assert.equal(check('{ x: 10, z: -40, r: 1 }'), null, 'a rock');
  });
  it('a machine left on the line is driven off it, clear of the ditches; those at work and those beside it stay', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => { park('dozer', 28, -40); park('grader', 10, -40); park('truck', 10, -10); await rwClearLine(${ROAD}, ['grader']); return { moved, off: segDist(state.vehicles[0].x, state.vehicles[0].z, ${ROAD}) }; })()`);
    assert.deepEqual([...r.moved].map(q => [...q]), [['dozer', true]]);
    assert.ok(r.off > 2.8 + 8.4 + 1.5, 'clear of the ditch and its heaps: ' + r.off);
  });
  it('a line his machines can not get to is given up for one they can', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      park('dozer', 60, -160); rwGearOwned = k => k === 'dozer' ? state.vehicles[0] : null; rwSay = () => {}; rwRender = () => {}; removeEditMesh = () => {};
      drvPlanFor = async (v, p) => (p.x < 0 ? null : [p]);   // (west of 0 nothing gets in)
      let n = 0; rwPickRoute = () => (n++ ? { from: { x: 20, z: -40 }, to: { x: 44, z: -40 } } : { from: { x: -60, z: -40 }, to: { x: -30, z: -40 } });
      const t = { title: '', data: { x: -40, z: -40, toX: -10, toZ: -40, width: 5.6 } }, ok = await rwReachableLine(t);
      const kept = { title: 'x', data: { x: 5, z: -40, toX: 30, toZ: -40, width: 5.6 } }; await rwReachableLine(kept);
      return { ok, x: t.data.x, toX: t.data.toX, kept: kept.data.x };
    })()`);
    assert.deepEqual({ ...r }, { ok: true, x: 20, toX: 44, kept: 5 });
  });
});
