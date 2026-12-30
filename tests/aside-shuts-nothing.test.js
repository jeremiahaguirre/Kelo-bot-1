'use strict';
// js/pushtools.js pushAside (BUG-742): the roller wheeled off a road's end stands where he really gets to with it and where it shuts nothing the job
// still needs. js/driving.js drvStep (BUG-743): a crawler beside its place with no room to swing freely turns to it, or is there.
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// The end of a road at (-48, -32): a shop to one side, the emptied barrow to the other. `held`: places he is stopped short of
async function aside(walls, { off = 4.6, barrow = [-48, -34.97, Math.PI], held = 0, key = 'roller' } = {}) {
  const { run } = loadBundle();
  return JSON.parse(await run(`(async () => {
    const mk = (key, x, z, ry) => { const M = pushTools[key] = { key, tool: PUSH_TOOLS[key], group: { visible: true, position: { set() {} }, rotation: {} }, tilt: { rotation: {} }, parts: {}, obstacles: [], held: false }; const d = M.tool.axle[1] * PUSH_U; Object.assign(M, { ax: x + Math.sin(ry) * d, az: z + Math.cos(ry) * d, ry, th: 0 }); return M; };
    worldObstacles = ${JSON.stringify(walls)}.map(b => obstacleBox(...b)); obstacleVersion++; keloNextFrame = async () => {}; state.riding = null;
    const e = { x: -60, z: -32, toX: -48, toZ: -32 }, M = mk('${key}', -47.6, -32, Math.PI / 2), went = [];
    ${barrow ? `const B = mk('barrow', ...${JSON.stringify(barrow)}); pushObstacle(B, true);` : ''}
    pushHeld = M; M.held = true; state.botPos = { x: -48.1, z: -32 }; keloMotion.heading = Math.PI / 2; let held = ${held};
    const stand = (x, z, h) => { state.botPos = { x, z }; keloMotion.heading = h; const g = M.tool.hold, d = M.tool.axle[1] * PUSH_U; Object.assign(M, { ry: h, ax: x + Math.sin(h) * (g + d), az: z + Math.cos(h) * (g + d) }); };
    // (he goes the way that is planned; stopped: a third of the way along it)
    pushWalk = async (x, z) => { went.push([+x.toFixed(2), +z.toFixed(2)]); const p = state.botPos, plan = pushRoutePlan(M.tool, { x: p.x, z: p.z, h: keloMotion.heading }, { x, z }, null, []); let q; do q = plan.next(); while (!q.done);
      if (!q.value) return false; const end = held-- > 0 ? q.value[Math.floor(q.value.length / 3)] : q.value[q.value.length - 1]; stand(end.x, end.z, end.h); return true; };
    pushToolLetGo = () => { pushHeld = null; M.held = false; pushObstacle(M, true); }; pushStepBack = async () => {}; let home = false; pushParkAt = async () => { home = true; return true; };
    await pushAside(e, ${off});
    const box = M.obstacles[0], d = (x, z) => obstacleProbe(box, x, z).d; let line = 99; for (let x = -60; x <= -48; x += 0.25) line = Math.min(line, d(x, -32));
    return JSON.stringify({ went, home, line, end: d(-48, -32), start: d(-60, -32), grips: ${barrow ? 'd(pushHoldSpot(pushTools.barrow, 1.5).x, pushHoldSpot(pushTools.barrow, 1.5).z)' : 9}, inShop: worldObstacles.some(o => !o.pushTool && obstacleProbe(o, box.x, box.z).d < 0) }); })()`));
}
const SHOP = [-54, -23.55, 7.3, 5.45];
describe('a tool wheeled aside from a road', () => {
  it('with a shop on one side of the end and the barrow on the other it goes elsewhere, and shuts neither end, line nor barrow', async () => {
    const r = await aside([SHOP]);
    assert.ok(r.went.length && !r.inShop && !r.home, JSON.stringify(r));
    assert.ok(r.end >= 2.9 && r.start >= 2.9 && r.line >= 1.2 && r.grips >= 1, JSON.stringify(r));
  });
  it('stopped on the way he goes on with it to another place', async () => {
    const r = await aside([SHOP], { held: 1 });
    assert.equal(r.went.length, 2, JSON.stringify(r)); assert.ok(r.end >= 2.9 && r.line >= 1.2, JSON.stringify(r));
  });
  it('on open ground straight beside the end, as before', async () => {
    const r = await aside([], { barrow: null });
    assert.deepEqual(r.went, [[-48, -27.4]]);
  });
  it('nowhere about: home with it, not left at the end', async () => {
    const r = await aside([[-54, -29.6, 16, 0.4], [-54, -34.4, 16, 0.4], [-43.4, -32, 0.4, 2.8], [-70, -32, 0.4, 2.8]], { barrow: null });
    assert.ok(r.home, JSON.stringify(r));
  });
});
describe('a crawler beside its place, no room to swing freely', () => {
  const step = async (spin, more = '') => { const { run } = loadBundle(); return JSON.parse(run(`(() => { let spun = 0; manSpinTo = () => { spun++; return ${spin}; }; drvRoom = () => false; drvMoversAhead = () => null;
    drvRiding = () => ({ tracked: true, half: 2.2, len: 9, kind: 'excavator', turnR: 5.6 }); state.riding = 'e'; const p = { x: 541.51, z: -10 }, m = { heading: -2.3, speed: 0.05 }; state.targetPos = { x: 542.08, z: -10.8 }; currentPath = [{ x: 542.08, z: -10.8 }]; drvState.nearEnough = null;
    const err = Math.atan2(0.57, -0.8) + 2.3 - Math.PI * 2, ask = () => drvStep(m, err, p, 0.98, 1 / 30); const a = ask(); ${more} return JSON.stringify({ spun, hold: a.hold, near: Boolean(drvState.nearEnough) }); })()`)); };
  it('turns to it on its tracks', async () => assert.deepEqual(await step(true), { spun: 1, hold: true, near: false }));
  it('its body has no room for that: it is there', async () => assert.deepEqual(await step(false), { spun: 1, hold: true, near: true }));
  it('turned once and no nearer: not again and again', async () => assert.deepEqual(await step(true, 'ask();'), { spun: 1, hold: true, near: true }));
});
describe('a wheeled machine with its place 1.2 to 2 u beside it', () => {
  const near = (tool, d) => { const { run } = loadBundle(); return JSON.parse(run(`(() => { drvRoom = () => false; drvMoversAhead = () => null; farmToolOn = () => ${tool}; manCorner = () => false; manTownGuard = () => null;
    const me = { v: { id: 'p', kind: 'pickup' }, tracked: false, half: 1.6, len: 8, kind: 'pickup', turnR: 5 }; drvRiding = () => me; manTurnNow = () => false; drvLegBlocked = () => false; drvLegBodyBlocked = () => false; drvOtherVehicles = () => [];
    state.riding = 'p'; const p = { x: 470, z: -60 }; state.targetPos = { x: 470, z: ${-60} + ${d} }; currentPath = [{ ...state.targetPos }]; drvState.nearEnough = null;
    drvStep({ heading: -Math.PI / 2, speed: 0 }, Math.PI / 2, p, ${d}, 1 / 30); return JSON.stringify(Boolean(drvState.nearEnough)); })()`)); };
  it('is there: no turn is planned so near', () => { assert.equal(near(false, 1.6), true); assert.equal(near(false, 1.9), true); });
  it('not with a farm tool on, nor from further off', () => { assert.equal(near(true, 1.6), false); assert.equal(near(false, 2.5), false); });
});
