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
  it('a machine set aside leaves him room to walk up to the one beside it: 0.7 u from the excavator he never got into the compactor again', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(() => { drvOtherVehicles = me => state.vehicles.filter(q => q !== me.v).map(q => ({ x: q.x, z: q.z, a: 0, hl: 4, hw: 1.5 })); drvInBox = (b, x, z, pad) => Math.abs(x - b.x) < b.hl + pad && Math.abs(z - b.z) < b.hw + pad;
      park('truck', 28, -40); park('mixer', 40, 0); const v = state.vehicles[0], gap = (g, aside) => rwRoomFor(v, { x: 40, z: 2 * drvSize(v, vehicleMeshes[v.id]).half + g }, 0, aside); return JSON.stringify([gap(0.9, false), gap(0.9, true), gap(2.6, true)]); })()`);
    assert.deepEqual(JSON.parse(r), [true, false, true]);
  });
  it('it is never sent to where another vehicle stands, nor half onto something', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      vehicleMeshes = {}; drvInBox = (b, x, z, pad) => Math.abs(x - b.x) < b.hl + pad && Math.abs(z - b.z) < b.hw + pad;
      drvOtherVehicles = me => state.vehicles.filter(v => v !== me.v).map(v => ({ x: v.x, z: v.z, hl: 4, hw: 1.5, v }));
      park('truck', 28, -40); const free = rwRoomFor(state.vehicles[0], { x: 28, z: -20 }, 0); await rwClearLine(${ROAD}); const a = { x: state.vehicles[0].x, z: state.vehicles[0].z };
      state.vehicles.length = 0; park('truck', 28, -40); park('mixer', a.x + 5, a.z); const taken = rwRoomFor(state.vehicles[0], a, 0);
      await rwClearLine(${ROAD}, ['mixer']); const b = state.vehicles[0];
      return { free, taken, off: segDist(b.x, b.z, ${ROAD}), apart: Math.abs(b.z - a.z) >= 3 || Math.abs(b.x - a.x - 5) >= 8 };
    })()`);
    assert.equal(r.free, true); assert.equal(r.taken, false); assert.ok(r.off > 12, 'off the line: ' + r.off); assert.ok(r.apart, 'not in the mixer');
  });
  it('no road over ground his machines do not drive, out to where the longest of them stands past its ends', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `drvTerrain = () => 1; pointBlocked = () => false; const at = bad => { drvBadGround = (x, z) => Math.abs(x - bad) < 0.7; return rwRouteOk(0, -40, 30, -40); }; [at(200), at(15), at(-6.5), at(36.5), at(-12)]`);
    assert.deepEqual([...r], [true, false, false, false, true]);
  });
  it('with no room beside the road a machine goes home to its bay; only the one whose turn it is stays on the line', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => { park('mixer', 15, -40); offLimits = (x, z) => z > -100; homeBayFor = () => ({ x: 80, z: -160, rotY: 0 }); await rwClearLine(${ROAD}); return { x: state.vehicles[0].x, n: moved.length }; })()`);
    assert.deepEqual({ ...r }, { x: 80, n: 1 });
    const turn = (key, loads) => [...runInCtx(ctx, `rwTurnOf({ data: { x: 0, z: -40, toX: 30, toZ: -40, width: 5.6, baseLoads: ${loads} } }, '${key}')`)];
    assert.deepEqual([turn('base', 0), turn('base', 99), turn('pave', 0), turn('grade', 0)], [['truck'], ['grader'], ['paver'], ['grader']]);
  });
});
